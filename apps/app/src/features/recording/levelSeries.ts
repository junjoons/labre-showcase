// 녹음 소리 크기(dBFS) 값을 0~1로 바꾸고 최근 값 고리·10초 평균 시계열·막대 줄이기를 계산한다.
// 순수 계산만 둔다. 녹음기·화면·파일은 다루지 않는다.
import type { LevelSeries } from './recordingModel';

/** 시계열 한 칸의 녹음 시각 길이(10초). */
export const LEVEL_STEP_MS = 10_000 as const;

/** 시계열 최대 칸 수(1500칸 = 4시간 10분). */
export const MAX_LEVEL_BUCKETS = 1500;

/** overviewBars 정규화 기준 최소값(너무 조용한 녹음을 5배 넘게 키우지 않는다). */
export const OVERVIEW_MIN_PEAK = 20;

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

const toBucketInt = (unitAvg: number): number => clamp(Math.round(unitAvg * 100), 0, 100);

const sanitizeCell = (el: unknown): number | null =>
  typeof el === 'number' && Number.isFinite(el) ? clamp(Math.round(el), 0, 100) : null;

/**
 * dBFS를 0~1로 바꾼다. 유한한 수면 clamp((db + 60) / 60, 0, 1), 아니면 null.
 * 바닥 0.1을 씌우는 recordingModel.barRatio와 별개다.
 */
export function levelUnit(db?: number | null): number | null {
  if (typeof db !== 'number' || !Number.isFinite(db)) return null;
  return clamp((db + 60) / 60, 0, 1);
}

/**
 * 실시간 파형용 최근 소리 크기 고리. 용량을 넘으면 오래된 값부터 밀려난다.
 * version은 유효한 push마다 1씩 늘어난다.
 */
export class LevelRing {
  private readonly buf: number[];
  private readonly cap: number;
  private head = 0;
  private len = 0;
  private _version = 0;

  constructor(capacity = 96) {
    this.cap = Number.isFinite(capacity) ? Math.max(0, Math.floor(capacity)) : 96;
    this.buf = new Array<number>(this.cap);
  }

  get size(): number {
    return this.len;
  }

  get version(): number {
    return this._version;
  }

  /** null·비유한 값은 무시한다. */
  push(unit: number | null | undefined): void {
    if (unit === null || unit === undefined || !Number.isFinite(unit)) return;
    if (this.cap === 0) return;
    if (this.len < this.cap) {
      this.buf[(this.head + this.len) % this.cap] = unit;
      this.len += 1;
    } else {
      this.buf[this.head] = unit;
      this.head = (this.head + 1) % this.cap;
    }
    this._version += 1;
  }

  /** 오래된 것부터 새것 순서 복사본. */
  values(): number[] {
    const out: number[] = [];
    for (let i = 0; i < this.len; i++) {
      out.push(this.buf[(this.head + i) % this.cap]!);
    }
    return out;
  }

  clear(): void {
    if (this.len === 0) return;
    this.head = 0;
    this.len = 0;
    this._version += 1;
  }
}

/**
 * 녹음 시각(totalMs, 일시정지 제외)에 맞춰 10초마다 평균 소리 크기(0~100 정수)를 쌓는다.
 * 건너뛴 칸은 null로 채우고, 최대 1500칸까지만 기록한다.
 */
export class SeriesBuilder {
  private readonly closed: (number | null)[];
  private curIdx = -1;
  private curSum = 0;
  private curCount = 0;

  constructor(initial?: LevelSeries) {
    this.closed = initial ? initial.v.slice(0, MAX_LEVEL_BUCKETS).map(sanitizeCell) : [];
  }

  /** unit이 null이거나 시각이 범위 밖(음수·한도 초과·이미 닫힌 칸)이면 무시한다. */
  add(elapsedMs: number, unit: number | null | undefined): void {
    if (unit === null || unit === undefined || !Number.isFinite(unit)) return;
    if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return;

    const idx = Math.floor(elapsedMs / LEVEL_STEP_MS);
    if (idx >= MAX_LEVEL_BUCKETS) return;

    const u = clamp(unit, 0, 1);

    if (this.curIdx === -1) {
      if (idx < this.closed.length) return;
      while (this.closed.length < idx) this.closed.push(null);
      this.curIdx = idx;
      this.curSum = u;
      this.curCount = 1;
      return;
    }

    if (idx < this.curIdx) return;

    if (idx === this.curIdx) {
      this.curSum += u;
      this.curCount += 1;
      return;
    }

    // 앞 칸을 평균으로 닫고 건너뛴 칸은 null로 채운다.
    this.closed.push(toBucketInt(this.curSum / this.curCount));
    while (this.closed.length < idx) this.closed.push(null);
    this.curIdx = idx;
    this.curSum = u;
    this.curCount = 1;
  }

  /** 지금 쌓는 칸도 평균으로 포함한 복사본. 값이 하나도 없으면 undefined. */
  snapshot(): LevelSeries | undefined {
    const v = this.closed.slice();
    if (this.curIdx >= 0 && this.curCount > 0) {
      v.push(toBucketInt(this.curSum / this.curCount));
    }
    if (v.length === 0 || !v.some((x) => x !== null)) return undefined;
    return { stepMs: LEVEL_STEP_MS, v };
  }
}

/**
 * 시계열을 n개 막대로 줄여 0~1로 정규화한다.
 * 각 칸은 null을 뺀 평균(전부 null이면 null), 기준은 max(20, 가장 큰 칸 평균).
 * series가 없거나 v가 비었거나 전부 null이면 null(화면이 파형 자리를 그리지 않는다). n ≤ 0이면 [].
 */
export function overviewBars(series: LevelSeries | undefined, n: number): (number | null)[] | null {
  if (!series || series.v.length === 0) return null;
  const v = series.v;
  let hasAny = false;
  for (let i = 0; i < v.length; i++) {
    const x = v[i];
    if (typeof x === 'number' && Number.isFinite(x)) {
      hasAny = true;
      break;
    }
  }
  if (!hasAny) return null;

  const count = Math.floor(n);
  if (!Number.isFinite(count) || count <= 0) return [];

  const len = v.length;
  const avgs: (number | null)[] = new Array<number | null>(count);
  let maxAvg = 0;

  for (let i = 0; i < count; i++) {
    const start = Math.floor((i * len) / count);
    const end = Math.max(start + 1, Math.floor(((i + 1) * len) / count));
    let sum = 0;
    let c = 0;
    for (let j = start; j < end; j++) {
      const x = v[j];
      if (typeof x === 'number' && Number.isFinite(x)) {
        sum += x;
        c += 1;
      }
    }
    if (c === 0) {
      avgs[i] = null;
    } else {
      const avg = sum / c;
      avgs[i] = avg;
      if (avg > maxAvg) maxAvg = avg;
    }
  }

  const scale = Math.max(OVERVIEW_MIN_PEAK, maxAvg);
  return avgs.map((a) => (a === null ? null : clamp(a / scale, 0, 1)));
}

/**
 * manifest의 levels 칸을 검사·정리한다.
 * stepMs가 10000이고 v가 배열이면 숫자는 0~100 정수로 자르고 그 밖은 null로 바꾼다.
 * 모양이 틀리면 undefined.
 */
export function parseLevels(x: unknown): LevelSeries | undefined {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return undefined;
  const obj = x as Record<string, unknown>;
  if (obj.stepMs !== LEVEL_STEP_MS || !Array.isArray(obj.v)) return undefined;
  return { stepMs: LEVEL_STEP_MS, v: obj.v.map(sanitizeCell) };
}

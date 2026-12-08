// 녹음 중 무대(시안 B+)의 머리 글·파형 막대와 점·중요 표시 깃발·진행 트랙 점·표시 칩을 계산하는 순수 함수(D-558).
// React·RN·녹음기·파일을 다루지 않는다. 기존 recordingView.pausedReason·recordingModel.phaseText는 건드리지 않는다.
import { clockOf, displayMs, formatTimer, type Recording } from './recordingModel';
import { STAGE } from './recordingTokens';
import { pausedReason } from './recordingView';

/** 중요 표시가 하나도 없을 때 칩 자리에 띄우는 안내(시안 B+). */
export const EMPTY_MARK_HINT = '중요한 순간에 깃발을 누르면 정리할 때 먼저 봐요';

export type StageLiveLabel = '녹음 중' | '일시정지' | '녹음이 멈췄어요';

export type StageHeader = {
  live: boolean;
  liveLabel: StageLiveLabel;
  timer: string;
  sub: string | null;
  reason: string | null;
};

/** 녹음 중 무대 위 상태 글·큰 타이머·시작 시각 줄·멈춤 안내. */
export function stageHeader(rec: Recording, elapsedMs: number, input: string | null): StageHeader {
  const live = rec.phase === 'recording';
  const liveLabel: StageLiveLabel =
    rec.phase === 'recording' ? '녹음 중' : rec.phase === 'paused' ? '일시정지' : '녹음이 멈췄어요';
  const timer = formatTimer((Number.isFinite(elapsedMs) ? elapsedMs : 0) / 1000);
  const trimmedInput = input?.trim() || null;
  const sub = live
    ? `${clockOf(rec.m.started_at)} 시작${trimmedInput ? ` · ${trimmedInput}` : ''}`
    : null;
  const reason =
    rec.phase === 'paused'
      ? '멈춘 동안은 녹음되지 않아요.'
      : rec.phase === 'system_paused'
        ? pausedReason('system_paused')
        : null;

  return { live, liveLabel, timer, sub, reason };
}

export type WaveBar = {
  x: number;
  h: number;
};

export type LiveWave = {
  playheadX: number;
  bars: WaveBar[];
  dots: number[];
  centerY: number;
  height: number;
};

/**
 * 최근 소리 값(0~1, 오래된 것부터)으로 왼쪽으로 흐르는 파형 막대와 미래 자리 점을 계산한다.
 * 소리 값이 없으면 null(파형 자리를 그리지 않는다).
 * 미래 점 x는 playheadX + step부터 width - 1 미만까지 step 간격(중심 x + bar/2, y centerY, 반지름 dotRadius).
 */
export function liveWave(
  units: readonly number[],
  width: number,
  height: number = STAGE.wave.h,
): LiveWave | null {
  if (units.length === 0 || !Number.isFinite(width) || width <= 0) return null;

  const { step, minBar, top, ampPad, playheadAt } = STAGE.wave;
  const playheadX = Math.round(width * playheadAt);
  const maxBars = Math.floor(playheadX / step);
  const k = Math.min(maxBars, units.length);
  const maxAmp = height - top - ampPad;
  const centerY = top + (height - top) / 2;

  const bars: WaveBar[] = [];
  const startIdx = units.length - k;
  for (let i = 0; i < k; i++) {
    const raw = units[startIdx + i]!;
    const unit = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0;
    bars.push({
      x: playheadX - (k - i) * step,
      h: Math.max(minBar, Math.round(unit * maxAmp)),
    });
  }

  const dots: number[] = [];
  for (let x = playheadX + step; x < width - 1; x += step) {
    dots.push(x);
  }

  return { playheadX, bars, dots, centerY, height };
}

/**
 * 파형 막대 창(k칸) 안에 남아 있는 중요 표시의 깃발 중심 x 좌표를 계산한다.
 * 표시한 뒤 지난 표본 수 age = floor((elapsedMs - markMs) / sampleMs)가 [0, k) 밖이면 뺀다.
 */
export function wavePins(
  marksMs: readonly number[],
  elapsedMs: number,
  k: number,
  playheadX: number,
  sampleMs: number,
): number[] {
  if (
    !Number.isFinite(elapsedMs) ||
    !Number.isFinite(k) ||
    k <= 0 ||
    !Number.isFinite(playheadX) ||
    !Number.isFinite(sampleMs) ||
    sampleMs <= 0
  ) {
    return [];
  }

  const { step, bar } = STAGE.wave;
  const halfBar = bar / 2;
  const out: number[] = [];

  for (let i = 0; i < marksMs.length; i++) {
    const markMs = marksMs[i]!;
    if (!Number.isFinite(markMs)) continue;
    const age = Math.floor((elapsedMs - markMs) / sampleMs);
    if (age >= 0 && age < k) {
      out.push(playheadX - age * step - step + halfBar);
    }
  }

  return out;
}

/** 지금까지 녹음한 전체 수업 트랙 위 중요 표시 점의 왼쪽 백분율(0~100). */
export function trackDots(marksMs: readonly number[], elapsedMs: number): number[] {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) {
    return marksMs.map(() => 0);
  }
  return marksMs.map((markMs) => {
    if (!Number.isFinite(markMs)) return 0;
    return Math.min(100, Math.max(0, (markMs / elapsedMs) * 100));
  });
}

export type TrackLabels = {
  start: string;
  now: string;
};

/** 진행 트랙 양 끝 라벨(시작 시각 / 지금). */
export function trackLabels(rec: Recording): TrackLabels {
  return {
    start: `${clockOf(rec.m.started_at)} 시작`,
    now: '지금',
  };
}

export type MarkChip = {
  text: string;
  label: string;
};

/** 가장 최근 중요 표시 max개를 오래된 것부터 칩 글과 화면 낭독 라벨로 돌려준다. */
export function markChips(rec: Recording, max: number = STAGE.chips.max): MarkChip[] {
  const marks = rec.m.marks;
  if (marks.length === 0 || !Number.isFinite(max)) return [];
  const limit = Math.floor(max);
  if (limit <= 0) return [];
  return marks.slice(-limit).map((k) => {
    const text = formatTimer(displayMs(rec.m, k) / 1000);
    return {
      text,
      label: `${clockOf(k.wall_ts)}에 표시, 녹음 ${text} 지점`,
    };
  });
}

export type StageFit = {
  compact: boolean;
  timerSize: number;
  timerLeading: number;
  waveH: number;
  waveMarginTop: number;
  trackMarginTop: number;
  chipsMarginTop: number;
  /** 칩 줄이 한 줄에 들어가는 개수. 좁은 무대에서는 줄이 둘로 꺾여 잘리지 않게 줄인다. */
  chipsMax: number;
};

const COMPACT_FIT = {
  timerSize: 64,
  timerLeading: 70,
  waveH: 52,
  waveMarginTop: 10,
  trackMarginTop: 14,
  chipsMarginTop: 12,
  chipsMax: 3,
} as const;

/** 평소 치수로 안 접고 그릴 때 무대 안 내용(과목 줄 자리·타이머·시작 시각·파형·트랙·칩 한 줄)이 차지하는 높이. */
export const STAGE_REGULAR_NEED =
  STAGE.pad.top +
  STAGE.timer.leading +
  STAGE.sub.marginTop +
  STAGE.sub.leading +
  STAGE.wave.marginTop +
  STAGE.wave.h +
  STAGE.track.marginTop +
  STAGE.track.h +
  STAGE.track.label.marginTop +
  STAGE.track.label.leading +
  STAGE.chips.marginTop +
  STAGE.chips.h +
  STAGE.pad.bottom;

/**
 * 무대 높이(pt)가 평소 내용 높이보다 낮으면(작은 화면, 예 iPhone SE 667pt) 타이머·파형·간격을 줄이고 칩을 3개까지만 둬
 * 중요 표시 칩 줄이 무대 안 아래에 남게 한다. 아직 모르거나 충분히 높으면 평소 치수 그대로.
 */
export function stageFit(stageH: number | null): StageFit {
  const compact =
    stageH !== null && Number.isFinite(stageH) && stageH > 0 && stageH < STAGE_REGULAR_NEED;
  if (!compact) {
    return {
      compact: false,
      timerSize: STAGE.timer.size,
      timerLeading: STAGE.timer.leading,
      waveH: STAGE.wave.h,
      waveMarginTop: STAGE.wave.marginTop,
      trackMarginTop: STAGE.track.marginTop,
      chipsMarginTop: STAGE.chips.marginTop,
      chipsMax: STAGE.chips.max,
    };
  }
  return { compact: true, ...COMPACT_FIT };
}

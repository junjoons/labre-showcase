import { describe, expect, it } from 'vitest';
import {
  LEVEL_STEP_MS,
  LevelRing,
  MAX_LEVEL_BUCKETS,
  SeriesBuilder,
  levelUnit,
  overviewBars,
  parseLevels,
} from './levelSeries';

describe('levelUnit', () => {
  it('dB 경계값과 비유한·누락 값을 0~1 또는 null로 바꾼다', () => {
    expect(levelUnit(-60)).toBe(0);
    expect(levelUnit(0)).toBe(1);
    expect(levelUnit(-30)).toBe(0.5);
    expect(levelUnit(-160)).toBe(0);
    expect(levelUnit(10)).toBe(1);
    expect(levelUnit(Number.NaN)).toBeNull();
    expect(levelUnit(Number.POSITIVE_INFINITY)).toBeNull();
    expect(levelUnit(Number.NEGATIVE_INFINITY)).toBeNull();
    expect(levelUnit(undefined)).toBeNull();
    expect(levelUnit(null)).toBeNull();
  });
});

describe('LevelRing', () => {
  it('기본 용량은 96이고 null은 무시한다', () => {
    const ring = new LevelRing();
    expect(ring.size).toBe(0);
    expect(ring.version).toBe(0);
    expect(ring.values()).toEqual([]);

    ring.push(null);
    ring.push(undefined);
    ring.push(Number.NaN);
    expect(ring.size).toBe(0);
    expect(ring.version).toBe(0);

    for (let i = 0; i < 100; i++) ring.push(i / 100);
    expect(ring.size).toBe(96);
    expect(ring.version).toBe(100);
    expect(ring.values()[0]).toBe(0.04);
    expect(ring.values()[95]).toBe(0.99);
  });

  it('용량을 넘으면 오래된 값부터 밀려나고 push마다 version이 1씩 늘어난다', () => {
    const ring = new LevelRing(3);
    ring.push(0.1);
    expect(ring.version).toBe(1);
    ring.push(0.2);
    expect(ring.version).toBe(2);
    ring.push(0.3);
    expect(ring.version).toBe(3);
    expect(ring.size).toBe(3);
    expect(ring.values()).toEqual([0.1, 0.2, 0.3]);

    ring.push(null);
    expect(ring.version).toBe(3);

    ring.push(0.4);
    expect(ring.version).toBe(4);
    expect(ring.size).toBe(3);
    expect(ring.values()).toEqual([0.2, 0.3, 0.4]);

    ring.push(0.5);
    expect(ring.version).toBe(5);
    expect(ring.values()).toEqual([0.3, 0.4, 0.5]);

    // values()는 복사본이라 수정해도 내부 상태가 안 바뀐다
    const copy = ring.values();
    copy.push(0.99);
    expect(ring.values()).toEqual([0.3, 0.4, 0.5]);

    ring.clear();
    expect(ring.size).toBe(0);
    expect(ring.values()).toEqual([]);
    const vAfterClear = ring.version;
    ring.push(0.7);
    expect(ring.version).toBe(vAfterClear + 1);
    expect(ring.values()).toEqual([0.7]);
  });
});

describe('SeriesBuilder', () => {
  it('값이 하나도 없으면 snapshot은 undefined다', () => {
    const b = new SeriesBuilder();
    expect(b.snapshot()).toBeUndefined();
    b.add(0, null);
    b.add(5000, undefined);
    b.add(10_000, Number.NaN);
    expect(b.snapshot()).toBeUndefined();
  });

  it('25초 동안 125ms 간격 값을 받으면 닫힌 칸 둘과 진행 칸 하나를 만든다', () => {
    const b = new SeriesBuilder();
    for (let t = 0; t < 25_000; t += 125) {
      // [0,10s): 0.2, [10s,20s): 0.6, [20s,25s): 0.9
      const unit = t < 10_000 ? 0.2 : t < 20_000 ? 0.6 : 0.9;
      b.add(t, unit);
    }
    expect(b.snapshot()).toEqual({ stepMs: LEVEL_STEP_MS, v: [20, 60, 90] });
  });

  it('일시정지로 녹음 시각이 안 늘면 칸이 늘어나지 않는다', () => {
    const b = new SeriesBuilder();
    b.add(0, 0.2);
    b.add(5_000, 0.4);
    // 일시정지 중에는 elapsedMs가 그대로(또는 호출이 멈춘 뒤 같은 시각으로 재개)
    b.add(5_000, 0.6);
    b.add(5_000, 0.8);
    expect(b.snapshot()).toEqual({ stepMs: LEVEL_STEP_MS, v: [50] });
  });

  it('칸을 건너뛰면 사이 칸을 null로 채운다', () => {
    const b = new SeriesBuilder();
    b.add(1_000, 0.4);
    // 10s~30s(칸 1, 2) 건너뜀
    b.add(32_000, 0.8);
    expect(b.snapshot()).toEqual({ stepMs: LEVEL_STEP_MS, v: [40, null, null, 80] });

    // 시작부터 앞 칸을 건너뛴 경우도 null로 채운다
    const b2 = new SeriesBuilder();
    b2.add(25_000, 0.5);
    expect(b2.snapshot()).toEqual({ stepMs: LEVEL_STEP_MS, v: [null, null, 50] });
  });

  it('칸 수 한도 1500을 넘으면 더 늘리지 않는다', () => {
    const b = new SeriesBuilder();
    for (let i = 0; i < MAX_LEVEL_BUCKETS + 20; i++) {
      b.add(i * LEVEL_STEP_MS, 0.5);
    }
    const snap = b.snapshot()!;
    expect(snap.v).toHaveLength(MAX_LEVEL_BUCKETS);
    expect(snap.v[0]).toBe(50);
    expect(snap.v[MAX_LEVEL_BUCKETS - 1]).toBe(50);
  });

  it('snapshot을 여러 번 불러도 내부 상태가 바뀌지 않는다', () => {
    const b = new SeriesBuilder();
    b.add(0, 0.2);
    const s1 = b.snapshot()!;
    const s2 = b.snapshot()!;
    expect(s1).toEqual({ stepMs: LEVEL_STEP_MS, v: [20] });
    expect(s2).toEqual({ stepMs: LEVEL_STEP_MS, v: [20] });
    expect(s1).not.toBe(s2);
    expect(s1.v).not.toBe(s2.v);

    // 반환값을 바꿔도 빌더에는 영향이 없다
    s1.v.push(99);
    b.add(2_000, 0.8);
    expect(b.snapshot()).toEqual({ stepMs: LEVEL_STEP_MS, v: [50] });
  });

  it('initial 시계열에서 이어서 쌓는다', () => {
    const b = new SeriesBuilder({ stepMs: LEVEL_STEP_MS, v: [30, 50] });
    expect(b.snapshot()).toEqual({ stepMs: LEVEL_STEP_MS, v: [30, 50] });
    // 이미 닫힌 칸 시각은 무시하고 새 칸부터 이어 간다
    b.add(15_000, 0.9);
    expect(b.snapshot()).toEqual({ stepMs: LEVEL_STEP_MS, v: [30, 50] });
    b.add(35_000, 0.7);
    expect(b.snapshot()).toEqual({ stepMs: LEVEL_STEP_MS, v: [30, 50, null, 70] });
  });
});

describe('overviewBars', () => {
  it('series가 없거나 비었거나 전부 null이면 null을 돌려준다', () => {
    expect(overviewBars(undefined, 10)).toBeNull();
    expect(overviewBars({ stepMs: LEVEL_STEP_MS, v: [] }, 10)).toBeNull();
    expect(overviewBars({ stepMs: LEVEL_STEP_MS, v: [null, null, null] }, 10)).toBeNull();
  });

  it('n이 0 이하이면 빈 배열을 돌려준다', () => {
    const s = { stepMs: LEVEL_STEP_MS, v: [40, 80] };
    expect(overviewBars(s, 0)).toEqual([]);
    expect(overviewBars(s, -5)).toEqual([]);
  });

  it('칸 평균과 정규화(기준 최소 20)를 계산하고 전부 null인 칸은 null로 둔다', () => {
    // 일반 크기: [20, 60] → 40, [80, 80] → 80, 기준 80 → [0.5, 1]
    expect(overviewBars({ stepMs: LEVEL_STEP_MS, v: [20, 60, 80, 80] }, 2)).toEqual([0.5, 1]);

    // null 제외 평균 + 전부 null인 칸
    // 칸0: [null, 40] → 40, 칸1: [null, null] → null, 칸2: [20, 20] → 20
    expect(overviewBars({ stepMs: LEVEL_STEP_MS, v: [null, 40, null, null, 20, 20] }, 3)).toEqual([
      1,
      null,
      0.5,
    ]);

    // 조용한 녹음: 최대 평균 10 < 20 → 기준 20으로 나눠 5배 넘게 키우지 않는다
    expect(overviewBars({ stepMs: LEVEL_STEP_MS, v: [5, 10] }, 2)).toEqual([0.25, 0.5]);

    // 전부 0이어도 null이 아니면 0 막대를 돌려준다
    expect(overviewBars({ stepMs: LEVEL_STEP_MS, v: [0, 0] }, 2)).toEqual([0, 0]);
  });

  it('원본 칸 수보다 n이 커도 n개 막대를 돌려준다', () => {
    expect(overviewBars({ stepMs: LEVEL_STEP_MS, v: [20, null, 80] }, 6)).toEqual([
      0.25,
      0.25,
      null,
      null,
      1,
      1,
    ]);
  });
});

describe('parseLevels', () => {
  it('모양이 틀리면 undefined를 돌려준다', () => {
    expect(parseLevels(undefined)).toBeUndefined();
    expect(parseLevels(null)).toBeUndefined();
    expect(parseLevels('levels')).toBeUndefined();
    expect(parseLevels(123)).toBeUndefined();
    expect(parseLevels([])).toBeUndefined();
    expect(parseLevels({})).toBeUndefined();
    expect(parseLevels({ stepMs: 5000, v: [10] })).toBeUndefined();
    expect(parseLevels({ stepMs: '10000', v: [10] })).toBeUndefined();
    expect(parseLevels({ stepMs: 10000, v: 'nope' })).toBeUndefined();
    expect(parseLevels({ stepMs: 10000, v: null })).toBeUndefined();
  });

  it('숫자는 0~100 정수로 자르고 문자열·비유한·null 등은 null로 바꾼다', () => {
    expect(
      parseLevels({
        stepMs: 10000,
        v: [-15, -0.4, 0, 12.4, 12.6, 100, 180, '50', null, undefined, Number.NaN, Infinity, true],
      }),
    ).toEqual({
      stepMs: 10000,
      v: [0, 0, 0, 12, 13, 100, 100, null, null, null, null, null, null],
    });
  });
});

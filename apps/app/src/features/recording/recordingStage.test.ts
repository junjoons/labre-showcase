import { describe, expect, it } from 'vitest';
import { LEVEL_SAMPLE_MS, LEVEL_SAMPLE_MS_REDUCED } from './recordingController';
import {
  REC_SETTINGS,
  phaseText,
  type Manifest,
  type Mark,
  type Phase,
  type Recording,
} from './recordingModel';
import {
  EMPTY_MARK_HINT,
  liveWave,
  markChips,
  STAGE_REGULAR_NEED,
  stageFit,
  stageHeader,
  trackDots,
  trackLabels,
  wavePins,
} from './recordingStage';
import { STAGE } from './recordingTokens';
import { pausedReason } from './recordingView';

const wall = (h: number, m: number, s = 0) => new Date(2026, 2, 4, h, m, s).toISOString();

const manifest = (over: Partial<Manifest> = {}): Manifest => ({
  v: 1,
  id: 'r1',
  started_at: wall(13, 2),
  settings: REC_SETTINGS,
  takes: [{ file: 'ExpoAudio/a.aac', offset_ms: 0, duration_ms: 0 }],
  marks: [],
  events: [],
  status: 'recording',
  health_at: wall(13, 2),
  consent: null,
  ...over,
});

const rec = (phase: Phase, over: Partial<Manifest> = {}): Recording => ({
  m: manifest(over),
  phase,
  fileSize: 0,
  grewAt: 0,
  stalled: false,
});

const makeMark = (mediaMs: number, h: number, m: number, take = 0): Mark => ({
  take,
  media_ms: mediaMs,
  wall_ts: wall(h, m),
  created_while: 'recording',
});

describe('stageHeader', () => {
  it('녹음 중에는 live=true, 시작 시각과 입력 장치 줄, reason=null을 돌려준다', () => {
    const r = rec('recording');
    expect(stageHeader(r, 12 * 60_000 + 34_000, 'iPhone 마이크')).toEqual({
      live: true,
      liveLabel: '녹음 중',
      timer: '12:34',
      sub: '13:02 시작 · iPhone 마이크',
      reason: null,
    });
  });

  it('입력 장치를 모르면 sub에 가운데 점( · )을 붙이지 않는다', () => {
    const r = rec('recording');
    const h = stageHeader(r, 3_665_000, null);
    expect(h).toEqual({
      live: true,
      liveLabel: '녹음 중',
      timer: '1:01:05',
      sub: '13:02 시작',
      reason: null,
    });
    expect(h.sub).not.toContain(' · ');
    expect(stageHeader(r, 0, '').sub).toBe('13:02 시작');
  });

  it('일시정지와 시스템 멈춤 라벨·안내를 구분하고 멈춤 상태에서는 sub가 null이다', () => {
    expect(stageHeader(rec('paused'), 45_000, 'iPhone 마이크')).toEqual({
      live: false,
      liveLabel: '일시정지',
      timer: '00:45',
      sub: null,
      reason: '멈춘 동안은 녹음되지 않아요.',
    });

    expect(stageHeader(rec('system_paused'), 90_000, 'iPhone 마이크')).toEqual({
      live: false,
      liveLabel: '녹음이 멈췄어요',
      timer: '01:30',
      sub: null,
      reason: pausedReason('system_paused'),
    });

    // 기존 pausedReason·phaseText는 바뀌지 않았다
    expect(pausedReason('paused')).toBe('일시정지 중이에요. 멈춘 동안은 녹음되지 않아요.');
    expect(phaseText('paused')).toBe('일시정지됨');
  });
});

describe('liveWave', () => {
  it('소리 값이 0개이면 null을 돌려준다(파형 자리를 그리지 않는다)', () => {
    expect(liveWave([], 329)).toBeNull();
    expect(liveWave([], 402)).toBeNull();
  });

  it('폭 329에서 playheadX=230, 최대 k=41, 막대 x·높이·점 17개·centerY=50·height=84를 계산한다', () => {
    const units = Array.from({ length: 96 }, (_, idx) => (idx % 2 === 0 ? 0.5 : 1));
    const w = liveWave(units, 329)!;

    expect(w).not.toBeNull();
    expect(w.playheadX).toBe(230);
    expect(w.height).toBe(STAGE.wave.h);
    expect(w.height).toBe(84);
    expect(w.centerY).toBe(50);

    // 96개 중 가장 최근 41개만 쓴다(index 55..95)
    expect(w.bars).toHaveLength(41);
    expect(w.bars[0]).toEqual({ x: 230 - 41 * 5.5, h: 64 }); // index 55 (홀수 -> 1.0 -> 64)
    expect(w.bars[1]).toEqual({ x: 230 - 40 * 5.5, h: 32 }); // index 56 (짝수 -> 0.5 -> 32)
    expect(w.bars[40]).toEqual({ x: 230 - 5.5, h: 64 }); // index 95 (가장 최근)

    // 미래 점: 235.5부터 328 미만까지 5.5 간격 -> 17개 (235.5 .. 323.5)
    expect(w.dots).toHaveLength(17);
    expect(w.dots[0]).toBe(235.5);
    expect(w.dots[w.dots.length - 1]).toBe(323.5);
    expect(w.dots.every((x) => x < 329 - 1)).toBe(true);
  });

  it('폭 402에서 playheadX=281, 최대 k=51, 점 21개를 계산한다', () => {
    const units = Array.from({ length: 96 }, () => 0.25);
    const w = liveWave(units, 402)!;

    expect(w.playheadX).toBe(281);
    expect(w.bars).toHaveLength(51);
    expect(w.bars[0]).toEqual({ x: 281 - 51 * 5.5, h: 16 });
    expect(w.bars[50]).toEqual({ x: 281 - 5.5, h: 16 });

    // 286.5부터 401 미만까지 5.5 간격 -> 21개 (286.5 .. 396.5; 다음 402는 제외)
    expect(w.dots).toHaveLength(21);
    expect(w.dots[0]).toBe(286.5);
    expect(w.dots[w.dots.length - 1]).toBe(396.5);
    expect(w.dots.every((x) => x < 402 - 1)).toBe(true);
  });

  it('값이 1개뿐이면 재생 선 바로 왼쪽에 막대 1개만 놓는다', () => {
    const w = liveWave([0.5], 329)!;
    expect(w.bars).toEqual([{ x: 230 - 5.5, h: 32 }]);
    expect(w.dots).toHaveLength(17);
  });

  it('소리 1.0은 높이 64, 0.0은 최소 높이 3을 돌려준다', () => {
    const w = liveWave([0.0, 1.0], 329)!;
    expect(w.bars).toEqual([
      { x: 230 - 2 * 5.5, h: 3 },
      { x: 230 - 1 * 5.5, h: 64 },
    ]);
  });
});

describe('wavePins', () => {
  it('age가 0 이상 k 미만일 때만 깃발 x를 포함하고 k 이상이나 음수 age는 뺀다', () => {
    const k = 41;
    const playheadX = 230;
    const elapsedMs = 20_000;
    const marksMs = [
      elapsedMs - 41 * LEVEL_SAMPLE_MS, // age = 41 (= k, 밖)
      elapsedMs - 40 * LEVEL_SAMPLE_MS - (LEVEL_SAMPLE_MS - 1), // age = 40 (= k - 1, 안)
      elapsedMs - 10 * LEVEL_SAMPLE_MS, // age = 10 (안)
      elapsedMs, // age = 0 (안, 가장 최근 막대 중심)
      elapsedMs + LEVEL_SAMPLE_MS, // age = -1 (미래, 밖)
    ];

    expect(wavePins(marksMs, elapsedMs, k, playheadX, LEVEL_SAMPLE_MS)).toEqual([
      playheadX - 40 * 5.5 - 5.5 + 1.5,
      playheadX - 10 * 5.5 - 5.5 + 1.5,
      playheadX - 0 * 5.5 - 5.5 + 1.5,
    ]);
  });

  it('동작 줄이기 간격(LEVEL_SAMPLE_MS_REDUCED)을 넘겨도 같은 규칙으로 계산한다', () => {
    const playheadX = 230;
    const elapsedMs = 50_000;
    const marksMs = [
      elapsedMs - 10 * LEVEL_SAMPLE_MS_REDUCED, // age = 10 (밖, k=10)
      elapsedMs - 9 * LEVEL_SAMPLE_MS_REDUCED, // age = 9 (안)
      elapsedMs - 2 * LEVEL_SAMPLE_MS_REDUCED - 500, // age = 2 (안)
    ];

    expect(wavePins(marksMs, elapsedMs, 10, playheadX, LEVEL_SAMPLE_MS_REDUCED)).toEqual([
      playheadX - 9 * 5.5 - 5.5 + 1.5,
      playheadX - 2 * 5.5 - 5.5 + 1.5,
    ]);
  });
});

describe('trackDots · trackLabels', () => {
  it('elapsedMs가 0 이하이거나 표시가 elapsedMs를 넘어도 0~100으로 자른다', () => {
    expect(trackDots([0, 5_000, 10_000], 0)).toEqual([0, 0, 0]);
    expect(trackDots([1_000], -500)).toEqual([0]);
    expect(trackDots([-100, 0, 2_500, 10_000, 15_000], 10_000)).toEqual([0, 0, 25, 100, 100]);
    expect(trackDots([], 10_000)).toEqual([]);
  });

  it('트랙 양 끝 라벨은 시작 시각과 지금이다', () => {
    expect(trackLabels(rec('recording'))).toEqual({
      start: '13:02 시작',
      now: '지금',
    });
  });
});

describe('markChips · EMPTY_MARK_HINT', () => {
  it('표시가 없으면 빈 배열이고 안내 문구는 시안 B+와 같다', () => {
    expect(markChips(rec('recording'))).toEqual([]);
    expect(EMPTY_MARK_HINT).toBe('중요한 순간에 깃발을 누르면 정리할 때 먼저 봐요');
  });

  it('표시가 5개 이상이면 가장 최근 4개를 오래된 것부터 돌려준다', () => {
    const marks: Mark[] = [
      makeMark(60_000, 13, 3),
      makeMark(120_000, 13, 4),
      makeMark(180_000, 13, 5),
      makeMark(240_000, 13, 6),
      makeMark(300_000, 13, 7),
      makeMark(3_665_000, 14, 3),
    ];
    const r = rec('recording', { marks });

    expect(markChips(r)).toEqual([
      { text: '03:00', label: '13:05에 표시, 녹음 03:00 지점' },
      { text: '04:00', label: '13:06에 표시, 녹음 04:00 지점' },
      { text: '05:00', label: '13:07에 표시, 녹음 05:00 지점' },
      { text: '1:01:05', label: '14:03에 표시, 녹음 1:01:05 지점' },
    ]);
    expect(markChips(r, 2)).toEqual([
      { text: '05:00', label: '13:07에 표시, 녹음 05:00 지점' },
      { text: '1:01:05', label: '14:03에 표시, 녹음 1:01:05 지점' },
    ]);
  });

  it('여러 조각(take)이 이어진 녹음에서도 displayMs로 전체 시각을 계산한다', () => {
    const r = rec('recording', {
      takes: [
        { file: 'ExpoAudio/a.aac', offset_ms: 0, duration_ms: 600_000 },
        { file: 'ExpoAudio/b.aac', offset_ms: 600_000, duration_ms: 120_000 },
      ],
      marks: [makeMark(30_000, 13, 12, 1)],
    });
    expect(markChips(r)).toEqual([{ text: '10:30', label: '13:12에 표시, 녹음 10:30 지점' }]);
  });
});

describe('순수 함수 불변성', () => {
  it('같은 입력을 여러 번 넣어도 늘 같은 결과를 돌려주고 입력을 바꾸지 않는다', () => {
    const r = rec('recording', {
      marks: [makeMark(60_000, 13, 3), makeMark(120_000, 13, 4)],
    });
    const units = [0.2, 0.4, 0.8];
    const marksMs = [60_000, 120_000];

    expect(stageHeader(r, 125_000, 'iPhone 마이크')).toEqual(
      stageHeader(r, 125_000, 'iPhone 마이크'),
    );
    expect(liveWave(units, 329)).toEqual(liveWave(units, 329));
    expect(wavePins(marksMs, 125_000, 41, 230, LEVEL_SAMPLE_MS)).toEqual(
      wavePins(marksMs, 125_000, 41, 230, LEVEL_SAMPLE_MS),
    );
    expect(trackDots(marksMs, 125_000)).toEqual(trackDots(marksMs, 125_000));
    expect(trackLabels(r)).toEqual(trackLabels(r));
    expect(markChips(r)).toEqual(markChips(r));
    expect(units).toEqual([0.2, 0.4, 0.8]);
    expect(marksMs).toEqual([60_000, 120_000]);
  });
});

describe('stageFit(무대 높이에 맞춘 치수)', () => {
  // iPhone SE 3세대: 높이 667pt, 제목 44, 무대 위 12, 아래 조작 묶음 224 + 간격 34, 상태 표시줄 20 -> 무대 약 333pt
  const SE_STAGE = 667 - 20 - 44 - 12 - (224 + 34);

  it('높이를 모르거나 큰 화면이면 평소 치수 그대로', () => {
    for (const h of [null, Number.NaN, 0, -5, STAGE_REGULAR_NEED, 448, 700]) {
      const f = stageFit(h);
      expect(f.compact).toBe(false);
      expect(f.timerSize).toBe(STAGE.timer.size);
      expect(f.waveH).toBe(STAGE.wave.h);
      expect(f.chipsMax).toBe(STAGE.chips.max);
    }
  });

  it('iPhone SE(무대 약 333pt)에서는 줄인 치수이고 칩 줄까지 한 화면에 들어간다', () => {
    const f = stageFit(SE_STAGE);
    expect(SE_STAGE).toBeLessThan(STAGE_REGULAR_NEED);
    expect(f.compact).toBe(true);
    const need =
      STAGE.pad.top +
      f.timerLeading +
      STAGE.sub.marginTop +
      STAGE.sub.leading +
      f.waveMarginTop +
      f.waveH +
      f.trackMarginTop +
      STAGE.track.h +
      STAGE.track.label.marginTop +
      STAGE.track.label.leading +
      f.chipsMarginTop +
      STAGE.chips.h +
      STAGE.pad.bottom;
    expect(need).toBeLessThanOrEqual(SE_STAGE);
    expect(f.chipsMax).toBeLessThan(STAGE.chips.max);
  });

  it('liveWave는 높이를 받으면 그 높이로 가운데를 잡는다', () => {
    const units = [0.5, 1];
    expect(liveWave(units, 329)!.height).toBe(STAGE.wave.h);
    const w = liveWave(units, 329, 52)!;
    expect(w.height).toBe(52);
    expect(w.centerY).toBe(STAGE.wave.top + (52 - STAGE.wave.top) / 2);
  });
});

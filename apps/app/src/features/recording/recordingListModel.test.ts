import { describe, expect, it } from 'vitest';
import type { RecordingRow } from '../../data/recordings';
import {
  LIST_LIMIT,
  dayWithWeekday,
  heroSubOf,
  listRowOf,
  savedCardOf,
  visibleRows,
} from './recordingListModel';
import { REC_SETTINGS, type Manifest, type Mark, type UploadState } from './recordingModel';
import { statusLine } from './recordingStatus';
import type { UploadProgress } from './upload';

const localIso = (y: number, month1: number, day: number, h: number, min: number, sec = 0) =>
  new Date(y, month1 - 1, day, h, min, sec).toISOString();

const emptyProgress: UploadProgress = { sent: 0, total: 0, active: 0 };

const upload = (over: Partial<UploadState> = {}): UploadState => ({
  course: null,
  takeBytes: null,
  parts: null,
  created: false,
  sent: [],
  signedAt: null,
  error: null,
  cleaned: false,
  ...over,
});

const marksOf = (n: number, wallIso: string): Mark[] =>
  Array.from({ length: n }, (_, i) => ({
    take: 0,
    media_ms: (i + 1) * 60_000,
    wall_ts: wallIso,
    created_while: 'recording' as const,
  }));

const manifest = (over: Partial<Manifest> = {}): Manifest => {
  const started = over.started_at ?? localIso(2026, 12, 7, 10, 44);
  return {
    v: 1,
    id: 'rec-1',
    started_at: started,
    ended_at: localIso(2026, 12, 7, 11, 59),
    settings: REC_SETTINGS,
    takes: [{ file: 'recordings/rec-1/rec-1-0.aac', offset_ms: 0, duration_ms: 75 * 60_000 }],
    marks: [],
    events: [],
    status: 'stopped',
    health_at: localIso(2026, 12, 7, 11, 59),
    consent: { version: 'v1', agreed_at: started },
    ...over,
  };
};

const row = (over: Partial<RecordingRow> = {}): RecordingRow => ({
  id: 'rec-1',
  courseName: null,
  startedAt: localIso(2026, 12, 7, 10, 44),
  endedAt: localIso(2026, 12, 7, 11, 59),
  status: 'ready',
  progress: 100,
  errorCode: null,
  ...over,
});

describe('dayWithWeekday', () => {
  it('월·일 앞에 0 없이 한 글자 요일(일~토)을 붙인다', () => {
    // 2026-12-06(일) ~ 2026-12-12(토)
    expect(dayWithWeekday(localIso(2026, 12, 6, 11, 44))).toBe('12/6 (일)');
    expect(dayWithWeekday(localIso(2026, 12, 7, 10, 44))).toBe('12/7 (월)');
    expect(dayWithWeekday(localIso(2026, 12, 8, 9, 0))).toBe('12/8 (화)');
    expect(dayWithWeekday(localIso(2026, 12, 9, 9, 0))).toBe('12/9 (수)');
    expect(dayWithWeekday(localIso(2026, 12, 10, 9, 0))).toBe('12/10 (목)');
    expect(dayWithWeekday(localIso(2026, 12, 11, 9, 0))).toBe('12/11 (금)');
    expect(dayWithWeekday(localIso(2026, 12, 12, 9, 0))).toBe('12/12 (토)');
    // 한 자리 월·일
    expect(dayWithWeekday(localIso(2026, 1, 5, 8, 3))).toBe('1/5 (월)');
  });
});

describe('시안 B+ 목록 네 줄 재현', () => {
  it('1) 전자기학 · 12/7 (월) · 10:44 · 1시간 15분 · 중요 표시 2개 · 받아쓰는 중 42%', () => {
    const start = localIso(2026, 12, 7, 10, 44);
    const end = localIso(2026, 12, 7, 11, 59);
    const m = manifest({
      id: 'em-1',
      started_at: start,
      ended_at: end,
      health_at: end,
      takes: [{ file: 'a.aac', offset_ms: 0, duration_ms: 75 * 60_000 }],
      marks: marksOf(2, start),
      upload: upload({ course: '전자기학' }),
    });
    const r = row({
      id: 'em-1',
      courseName: '전자기학',
      startedAt: start,
      endedAt: end,
      status: 'transcribing',
      progress: 42,
    });

    const item = listRowOf(m, r, emptyProgress);
    expect(item).toEqual({
      id: 'em-1',
      course: '전자기학',
      title: '전자기학 · 12/7 (월)',
      sub: '10:44 · 1시간 15분',
      markCount: 2,
      status: {
        kind: 'progress',
        text: '받아쓰는 중 42%',
        percent: 42,
        canRetry: false,
      },
    });
    expect(heroSubOf(item)).toBe('10:44 · 1시간 15분 · 중요 표시 2개');
  });

  it('2) 회로이론 · 12/6 (일) · 11:44 · 1시간 15분 · 정리 끝(확인할 일정 문구 없음)', () => {
    const start = localIso(2026, 12, 6, 11, 44);
    const end = localIso(2026, 12, 6, 12, 59);
    const m = manifest({
      id: 'cir-1',
      started_at: start,
      ended_at: end,
      health_at: end,
      takes: [{ file: 'a.aac', offset_ms: 0, duration_ms: 75 * 60_000 }],
      upload: upload({ course: '회로이론' }),
    });
    const r = row({
      id: 'cir-1',
      courseName: '회로이론',
      startedAt: start,
      endedAt: end,
      status: 'ready',
    });

    const item = listRowOf(m, r, emptyProgress);
    expect(item).toEqual({
      id: 'cir-1',
      course: '회로이론',
      title: '회로이론 · 12/6 (일)',
      sub: '11:44 · 1시간 15분',
      markCount: 0,
      status: {
        kind: 'done',
        text: '정리 끝',
        percent: null,
        canRetry: false,
      },
    });
    expect(heroSubOf(item)).toBe('11:44 · 1시간 15분');
    expect(item.status.text).not.toContain('확인할 일정');
  });

  it('3) 과목A · 12/3 (목) · 16:02 · 1시간 8분 · 정리 끝', () => {
    const start = localIso(2026, 12, 3, 16, 2);
    const end = localIso(2026, 12, 3, 17, 10);
    const m = manifest({
      id: 'phy-1',
      started_at: start,
      ended_at: end,
      health_at: end,
      takes: [{ file: 'a.aac', offset_ms: 0, duration_ms: 68 * 60_000 }],
      upload: upload({ course: '과목A' }),
    });
    const r = row({
      id: 'phy-1',
      courseName: '과목A',
      startedAt: start,
      endedAt: end,
      status: 'ready',
    });

    const item = listRowOf(m, r, emptyProgress);
    expect(item).toEqual({
      id: 'phy-1',
      course: '과목A',
      title: '과목A · 12/3 (목)',
      sub: '16:02 · 1시간 8분',
      markCount: 0,
      status: {
        kind: 'done',
        text: '정리 끝',
        percent: null,
        canRetry: false,
      },
    });
  });

  it('4) 과목D · 12/2 (수) · 09:01 · 1시간 12분 · 올리지 못했어요 · 다시 올려 주세요(canRetry true)', () => {
    const start = localIso(2026, 12, 2, 9, 1);
    const end = localIso(2026, 12, 2, 10, 13);
    const m = manifest({
      id: 'calc-1',
      started_at: start,
      ended_at: end,
      health_at: end,
      takes: [{ file: 'a.aac', offset_ms: 0, duration_ms: 72 * 60_000 }],
      upload: upload({ course: '과목D', error: 'error' }),
    });

    const item = listRowOf(m, null, { sent: 3, total: 11, active: 0 });
    expect(item).toEqual({
      id: 'calc-1',
      course: '과목D',
      title: '과목D · 12/2 (수)',
      sub: '09:01 · 1시간 12분',
      markCount: 0,
      status: {
        kind: 'error',
        text: '올리지 못했어요 · 다시 올려 주세요',
        percent: null,
        canRetry: true,
      },
    });
  });
});

describe('listRowOf: 과목·길이·올리는 중 퍼센트·서버 상태', () => {
  it('과목 우선순위는 m.upload가 있으면 upload.course만, 없으면 m.course → row?.courseName → null(과목 없음)', () => {
    const m1 = manifest({
      course: '녹음중과목',
      upload: upload({ course: '올리기과목' }),
    });
    expect(listRowOf(m1, row({ courseName: '서버과목' }), emptyProgress).course).toBe('올리기과목');

    // 정리 화면에서 '과목 없음'을 고르면 upload.course가 null이고, 녹음 중 고른 과목으로 되돌아가지 않는다(F4)
    const m2 = manifest({ course: '녹음중과목', upload: upload({ course: null }) });
    const none2 = listRowOf(m2, row({ courseName: '서버과목' }), emptyProgress);
    expect(none2.course).toBeNull();
    expect(none2.title).toMatch(/^과목 없음 · /);
    expect(savedCardOf(m2, row({ courseName: '서버과목' }), emptyProgress).course).toBeNull();

    const m3 = manifest({ upload: undefined });
    expect(listRowOf(m3, row({ courseName: '서버과목' }), emptyProgress).course).toBe('서버과목');

    const m4 = manifest({ upload: undefined });
    const none = listRowOf(m4, null, emptyProgress);
    expect(none.course).toBeNull();
    expect(none.title).toBe('과목 없음 · 12/7 (월)');
  });

  it('길이 1분 안쪽은 formatLength 규칙 그대로 쓴다', () => {
    const m = manifest({
      takes: [{ file: 'a.aac', offset_ms: 0, duration_ms: 35_000 }],
    });
    expect(listRowOf(m, null, emptyProgress).sub).toBe('10:44 · 1분 안쪽');
  });

  it('올리는 중 퍼센트(3/11 → 27), total 0이면 percent null', () => {
    const m = manifest({ upload: upload() });
    const p3of11: UploadProgress = { sent: 3, total: 11, active: 1 };

    const localOnly = listRowOf(m, null, p3of11);
    expect(localOnly.status).toEqual({
      kind: 'progress',
      text: '올리는 중',
      percent: 27,
      canRetry: false,
    });

    const uploadingRow = listRowOf(m, row({ status: 'uploading', progress: 0 }), p3of11);
    expect(uploadingRow.status).toEqual({
      kind: 'progress',
      text: '올리는 중',
      percent: 27,
      canRetry: false,
    });

    const zeroTotal = listRowOf(m, null, { sent: 0, total: 0, active: 0 });
    expect(zeroTotal.status).toEqual({
      kind: 'progress',
      text: '올리는 중',
      percent: null,
      canRetry: false,
    });
  });

  it('받아쓰는 중 percent는 0~100으로 자른다', () => {
    const m = manifest();
    expect(
      listRowOf(m, row({ status: 'transcribing', progress: -12 }), emptyProgress).status.percent,
    ).toBe(0);
    expect(
      listRowOf(m, row({ status: 'transcribing', progress: 140 }), emptyProgress).status.percent,
    ).toBe(100);
  });

  it('서버 상태별 text·kind·canRetry가 statusLine과 같고, transcribing 밖은 percent null', () => {
    const m = manifest();
    const cases: Partial<RecordingRow>[] = [
      { status: 'uploaded', errorCode: null },
      { status: 'uploaded', errorCode: 'stt_cap' },
      { status: 'uploaded', errorCode: 'stt_points_exhausted' },
      { status: 'verifying' },
      { status: 'transcribed' },
      { status: 'summarizing' },
      { status: 'ready' },
      { status: 'short' },
      { status: 'empty' },
      { status: 'failed', errorCode: 'upload_incomplete' },
      { status: 'failed', errorCode: 'stt_timeout' },
    ];

    for (const c of cases) {
      const r = row(c);
      const expected = statusLine(m.upload, r);
      const actual = listRowOf(m, r, { sent: 3, total: 11, active: 0 }).status;
      expect(actual).toEqual({
        kind: expected.tone,
        text: expected.text,
        percent: null,
        canRetry: expected.canRetry,
      });
    }
  });
});

describe('savedCardOf', () => {
  it('과목·시각 줄(중요 표시 포함)·큰 길이(1시간 이상/미만)·상태를 계산한다', () => {
    const start = localIso(2026, 12, 7, 10, 44);
    const end = localIso(2026, 12, 7, 11, 59);
    const m = manifest({
      started_at: start,
      ended_at: end,
      takes: [{ file: 'a.aac', offset_ms: 0, duration_ms: 75 * 60_000 }],
      marks: marksOf(2, start),
      upload: upload({ course: '전자기학' }),
    });

    const card = savedCardOf(m, null, { sent: 3, total: 11, active: 1 });
    expect(card).toEqual({
      course: '전자기학',
      courseLabel: '전자기학',
      timeLine: '12/7 (월) 10:44–11:59 · 중요 표시 2개',
      big: '1:15:00',
      status: {
        kind: 'progress',
        text: '올리는 중',
        percent: 27,
        canRetry: false,
        label: '올리는 중 27%',
      },
    });

    // total 0이면 label은 '올리는 중'
    const zero = savedCardOf(m, null, emptyProgress);
    expect(zero.status.percent).toBeNull();
    expect(zero.status.label).toBe('올리는 중');

    // 1시간 미만 큰 길이('45:12'), 과목 없음, 중요 표시 없음
    const shortM = manifest({
      started_at: localIso(2026, 12, 7, 10, 0),
      ended_at: localIso(2026, 12, 7, 10, 45, 12),
      takes: [{ file: 'a.aac', offset_ms: 0, duration_ms: (45 * 60 + 12) * 1000 }],
      marks: [],
    });
    const shortCard = savedCardOf(shortM, row({ status: 'ready' }), emptyProgress);
    expect(shortCard).toEqual({
      course: null,
      courseLabel: '과목 없음',
      timeLine: '12/7 (월) 10:00–10:45',
      big: '45:12',
      status: {
        kind: 'done',
        text: '정리 끝',
        percent: null,
        canRetry: false,
        label: '정리 끝',
      },
    });
  });

  it('자정 넘김(ended_at이 다음 날)과 ended_at 없는 기록(health_at 대체)', () => {
    const midnight = manifest({
      started_at: localIso(2026, 12, 7, 23, 30),
      ended_at: localIso(2026, 12, 8, 0, 45),
      health_at: localIso(2026, 12, 8, 0, 45),
      takes: [{ file: 'a.aac', offset_ms: 0, duration_ms: 75 * 60_000 }],
      upload: upload({ course: '전자기학' }),
    });
    const midCard = savedCardOf(midnight, null, emptyProgress);
    expect(midCard.timeLine).toBe('12/7 (월) 23:30–00:45');
    expect(midCard.big).toBe('1:15:00');

    const noEnded = manifest({
      started_at: localIso(2026, 12, 7, 10, 44),
      ended_at: undefined,
      health_at: localIso(2026, 12, 7, 11, 20),
      takes: [{ file: 'a.aac', offset_ms: 0, duration_ms: 36 * 60_000 }],
    });
    const noEndedCard = savedCardOf(noEnded, null, emptyProgress);
    expect(noEndedCard.timeLine).toBe('12/7 (월) 10:44–11:20');
    expect(noEndedCard.big).toBe('36:00');
  });

  it('올리기 오류가 있으면 savedCard status.label도 오류 문구다', () => {
    const failed = manifest({
      upload: upload({ course: '과목D', error: 'error' }),
    });
    const card = savedCardOf(failed, null, { sent: 3, total: 11, active: 0 });
    expect(card.status).toEqual({
      kind: 'error',
      text: '올리지 못했어요 · 다시 올려 주세요',
      percent: null,
      canRetry: true,
      label: '올리지 못했어요 · 다시 올려 주세요',
    });
  });
});

describe('visibleRows와 방어 동작(옛 manifest·서버 행만 있는 기록)', () => {
  it('LIST_LIMIT = 4이고 최근순 앞 4개만 원본 변경 없이 돌려준다', () => {
    expect(LIST_LIMIT).toBe(4);
    const all = Array.from({ length: 6 }, (_, i) => manifest({ id: `r-${i}` }));
    const shown = visibleRows(all);
    expect(shown.map((m) => m.id)).toEqual(['r-0', 'r-1', 'r-2', 'r-3']);
    expect(all).toHaveLength(6);
    expect(visibleRows(all.slice(0, 2)).map((m) => m.id)).toEqual(['r-0', 'r-1']);
    expect(visibleRows([])).toEqual([]);
  });

  it('옛 manifest(course·levels·ended_at·upload 없음)에서도 던지지 않는다', () => {
    const legacy: Manifest = {
      v: 1,
      id: 'legacy-1',
      started_at: localIso(2026, 12, 7, 10, 44),
      settings: REC_SETTINGS,
      takes: [{ file: 'ExpoAudio/a.aac', offset_ms: 0, duration_ms: 25 * 60_000 }],
      marks: [],
      events: [],
      status: 'stopped',
      health_at: localIso(2026, 12, 7, 11, 9),
      consent: null,
    };

    const item = listRowOf(legacy, null, emptyProgress);
    expect(item.id).toBe('legacy-1');
    expect(item.course).toBeNull();
    expect(item.title).toBe('과목 없음 · 12/7 (월)');
    expect(item.sub).toBe('10:44 · 25분');
    expect(item.markCount).toBe(0);

    const card = savedCardOf(legacy, null, emptyProgress);
    expect(card.course).toBeNull();
    expect(card.courseLabel).toBe('과목 없음');
    expect(card.timeLine).toBe('12/7 (월) 10:44–11:09');
    expect(card.big).toBe('25:00');
  });

  it('서버 행만 있는 기록(manifest null, endedAt 있음/없음)에서도 던지지 않는다', () => {
    const serverWithEnd = row({
      id: 'srv-1',
      courseName: '회로이론',
      startedAt: localIso(2026, 12, 6, 11, 44),
      endedAt: localIso(2026, 12, 6, 12, 59),
      status: 'ready',
    });
    const item1 = listRowOf(null, serverWithEnd, emptyProgress);
    expect(item1).toEqual({
      id: 'srv-1',
      course: '회로이론',
      title: '회로이론 · 12/6 (일)',
      sub: '11:44 · 1시간 15분',
      markCount: 0,
      status: { kind: 'done', text: '정리 끝', percent: null, canRetry: false },
    });
    const card1 = savedCardOf(null, serverWithEnd, emptyProgress);
    expect(card1.timeLine).toBe('12/6 (일) 11:44–12:59');
    expect(card1.big).toBe('1:15:00');

    const serverNoEnd = row({
      id: 'srv-2',
      courseName: null,
      startedAt: localIso(2026, 12, 6, 11, 44),
      endedAt: null,
      status: 'verifying',
    });
    const item2 = listRowOf(null, serverNoEnd, emptyProgress);
    expect(item2.title).toBe('과목 없음 · 12/6 (일)');
    expect(item2.sub).toBe('11:44');
    expect(item2.status).toEqual({
      kind: 'progress',
      text: '확인 중',
      percent: null,
      canRetry: false,
    });
    const card2 = savedCardOf(null, serverNoEnd, emptyProgress);
    expect(card2.timeLine).toBe('12/6 (일) 11:44');
    expect(card2.big).toBe('00:00');
  });
});

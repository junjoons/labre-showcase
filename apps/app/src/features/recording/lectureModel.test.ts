import { describe, expect, it } from 'vitest';
import type { LectureItem, LectureMark } from '../../data/lecture';
import type { RecordingRow } from '../../data/recordings';
import {
  checkReason,
  doneSection,
  heardLine,
  itemView,
  lectureCardView,
  markLine,
  mdLabel,
  notesCaption,
  splitItems,
} from './lectureModel';

const base: LectureItem = {
  id: 'i1',
  recordingId: 'r1',
  kind: 'change',
  title: '회로이론 퀴즈',
  quote: '퀴즈는 20일 말고 25일에 보겠습니다.',
  startMs: (11 * 60 + 2) * 1000,
  resolvedDate: '2026-03-25',
  resolvedTime: null,
  dateCandidates: ['2026-03-25'],
  checks: ['time_unknown'],
  lmsPreviousYmd: '2026-03-20',
  confidence: 0.91,
  needsConfirmation: false,
  status: 'pending',
  chosenDate: null,
  registeredItemId: null,
  reminderSeq: null,
  reminderError: null,
};
const item = (p: Partial<LectureItem>): LectureItem => ({ ...base, ...p });

const row = (p: Partial<RecordingRow>): RecordingRow => ({
  id: 'r1',
  courseName: '회로이론',
  startedAt: '2026-03-04T01:30:00Z',
  endedAt: '2026-03-04T02:45:00Z',
  status: 'ready',
  progress: 100,
  errorCode: null,
  ...p,
});

describe('날짜·시각 글', () => {
  it('M/D(요일)', () => {
    expect(mdLabel('2026-03-25')).toBe('3/25(수)');
    expect(mdLabel('2026-03-20')).toBe('3/20(금)');
  });
  it('들은 위치는 mm:ss, 한 시간 넘으면 h:mm:ss', () => {
    expect(heardLine(662_000)).toBe('11:02에 들음');
    expect(heardLine(3_725_000)).toBe('1:02:05에 들음');
  });
});

describe('S-10 구역', () => {
  it('상태마다 한 줄', () => {
    expect(doneSection(undefined, row({ status: 'verifying' }))).toMatchObject({
      kind: 'status',
      line: { text: '확인 중' },
    });
    expect(doneSection(undefined, row({ status: 'transcribing', progress: 42 }))).toMatchObject({
      kind: 'status',
      line: { text: '받아쓰는 중 42%' },
    });
    expect(doneSection(undefined, row({ status: 'summarizing' }))).toMatchObject({
      kind: 'status',
      line: { text: '정리 중' },
    });
    expect(doneSection(undefined, row({ status: 'ready' }))).toMatchObject({ kind: 'notes' });
    for (const status of ['short', 'empty', 'failed'] as const)
      expect(doneSection(undefined, row({ status }))).toMatchObject({ kind: 'status' });
  });
  it('서버 행이 없으면 올리는 중', () => {
    expect(doneSection(undefined, null)).toMatchObject({
      kind: 'status',
      line: { text: '올리는 중' },
    });
  });
});

describe('항목 카드', () => {
  it('변경: 날짜는 M/D(요일), 시각 없으면 시각 미정, 기존 날짜와 들은 시각', () => {
    const v = itemView(base);
    expect(v.tag).toEqual({ label: '변경', tone: 'changed' });
    expect(v.whenLine).toBe('3/25(수) · 시각 미정');
    expect(v.previousLine).toBe('기존 3/20(금)');
    expect(v.heardLine).toBe('11:02에 들음');
    expect(v.stage).toBe('decide');
    expect(v.canApprove).toBe(true);
    expect(v.reason).toBeNull();
  });
  it('시각은 resolved_time이 있을 때만', () => {
    expect(itemView(item({ resolvedTime: '18:00', kind: 'quiz' })).whenLine).toBe('3/25(수) 18:00');
  });
  it('태그는 종류별', () => {
    expect(itemView(item({ kind: 'quiz' })).tag.label).toBe('퀴즈');
    expect(itemView(item({ kind: 'exam' })).tag.label).toBe('시험');
    expect(itemView(item({ kind: 'assignment' })).tag.label).toBe('과제');
    expect(itemView(item({ kind: 'notice' })).tag.label).toBe('공지');
  });
  it('LMS와 같으면 기존 줄 없음', () => {
    expect(itemView(item({ lmsPreviousYmd: null })).previousLine).toBeNull();
  });
  it('확인 필요: 이유 한 줄과 확인 필요 태그 표시', () => {
    const v = itemView(item({ needsConfirmation: true, checks: ['single_path', 'time_unknown'] }));
    expect(v.needsCheck).toBe(true);
    expect(v.reason).toBe(checkReason(['single_path', 'time_unknown']));
    expect(v.reason).toBe('한 번만 들려서 맞는지 확인이 필요해요');
  });
  it('time_unknown만 있으면 이유가 없다', () => {
    expect(checkReason(['time_unknown'])).toBeNull();
    expect(checkReason([])).toBeNull();
  });
  it('모르는 코드는 이유로 보이지 않는다', () => {
    expect(checkReason(['zzz_new_code'])).toBeNull();
  });

  describe('후보 날짜 둘', () => {
    const two = item({
      resolvedDate: null,
      dateCandidates: ['2026-03-23', '2026-03-30'],
      checks: ['week_boundary'],
      needsConfirmation: true,
    });
    it('고르기 전에는 날짜 확인 필요, 등록 잠금', () => {
      const v = itemView(two);
      expect(v.whenLine).toBe('날짜 확인 필요 · 시각 미정');
      expect(v.choices).toEqual([
        { ymd: '2026-03-23', label: '3/23(월)' },
        { ymd: '2026-03-30', label: '3/30(월)' },
      ]);
      expect(v.canApprove).toBe(false);
      expect(v.needsCheck).toBe(true);
    });
    it('고르면 그 날짜가 보이고 등록이 풀린다', () => {
      const v = itemView(two, '2026-03-30');
      expect(v.whenLine).toBe('3/30(월) · 시각 미정');
      expect(v.canApprove).toBe(true);
      expect(v.picked).toBe('2026-03-30');
    });
    it('후보 밖 날짜는 고른 것으로 보지 않는다', () => {
      expect(itemView(two, '2026-04-01').canApprove).toBe(false);
    });
    it('결정한 뒤에는 고르기 칸이 없다', () => {
      const v = itemView({ ...two, status: 'approved', chosenDate: '2026-03-23' });
      expect(v.choices).toBeNull();
      expect(v.whenLine).toBe('3/23(월) · 시각 미정');
    });
  });

  describe('결과 글과 되돌리기', () => {
    it('approved: 등록하는 중, 되돌리기 있음', () => {
      const v = itemView(item({ status: 'approved', chosenDate: '2026-03-25' }));
      expect(v.stage).toBe('working');
      expect(v.result).toBe('3/25(수)로 등록하는 중이에요');
      expect(v.canUndo).toBe(true);
    });
    it('registered: 알림 시각은 DB 칸(날짜·알림 번호)에서, 되돌리기 없음', () => {
      const v = itemView(
        item({
          status: 'registered',
          chosenDate: '2026-03-25',
          reminderSeq: 4,
          registeredItemId: 'u1',
        }),
      );
      expect(v.stage).toBe('done');
      expect(v.result).toBe('3/25(수)로 등록했어요 · 3/24(화) 18:00에 다시 알려 드릴게요');
      expect(v.canUndo).toBe(false);
    });
    it('registered: 알림을 못 걸었으면 그 사실과 이유', () => {
      const past = itemView(
        item({ status: 'registered', chosenDate: '2026-03-25', reminderError: 'past' }),
      );
      expect(past.result).toBe(
        '3/25(수)로 등록했어요 · 알림은 걸지 못했어요: 알림 시각이 이미 지났어요',
      );
      const limit = itemView(
        item({ status: 'registered', chosenDate: '2026-03-25', reminderError: 'routine_limit' }),
      );
      expect(limit.result).toContain('켜 둔 알림 루틴이 가득 찼어요');
      const other = itemView(
        item({ status: 'registered', chosenDate: '2026-03-25', reminderError: 'x_y' }),
      );
      expect(other.result).toBe('3/25(수)로 등록했어요 · 알림은 걸지 못했어요');
    });
    it('registered: 알림 칸이 모두 비면 날짜만', () => {
      const v = itemView(item({ status: 'registered', chosenDate: '2026-03-25' }));
      expect(v.result).toBe('3/25(수)로 등록했어요');
    });
    it('ignored: 기존 일정은 그대로, 되돌리기 있음', () => {
      const v = itemView(item({ status: 'ignored' }));
      expect(v.result).toBe('무시했어요 · 기존 일정은 그대로예요');
      expect(v.canUndo).toBe(true);
      expect(v.stage).toBe('ignored');
    });
    it('failed: 되돌리기 없음', () => {
      const v = itemView(item({ status: 'failed', chosenDate: '2026-03-25' }));
      expect(v.result).toBe('등록하지 못했어요');
      expect(v.canUndo).toBe(false);
    });
    it('pending은 결과가 없다', () => {
      const v = itemView(base);
      expect(v.result).toBeNull();
      expect(v.canUndo).toBe(false);
    });
  });
});

describe('항목 나누기', () => {
  const dated = (id: string, p: Partial<LectureItem>) => item({ id, ...p });
  it('확인 필요가 위, 그다음 들은 순서. 날짜 없는 안내는 따로', () => {
    const list = [
      dated('a', { startMs: 100_000 }),
      dated('b', { startMs: 900_000, needsConfirmation: true }),
      dated('c', {
        startMs: 50_000,
        kind: 'notice',
        resolvedDate: null,
        dateCandidates: [],
        checks: [],
      }),
      dated('d', { startMs: 10_000 }),
    ];
    const { dated: d, undated } = splitItems(list);
    expect(d.map((v) => v.id)).toEqual(['b', 'd', 'a']);
    expect(undated.map((v) => v.id)).toEqual(['c']);
  });
  it('날짜는 없지만 후보가 있으면 일정 쪽이다', () => {
    const { dated: d, undated } = splitItems([
      item({ resolvedDate: null, dateCandidates: ['2026-03-23', '2026-03-30'] }),
    ]);
    expect(d).toHaveLength(1);
    expect(undated).toHaveLength(0);
  });
});

describe('표시한 순간과 정리 글', () => {
  it('시각과 한 줄', () => {
    const m: LectureMark = {
      atMs: 38 * 60_000 + 5_000,
      summary: '키르히호프 법칙 예제',
      actionable: false,
    };
    expect(markLine(m)).toBe('38:05 · 키르히호프 법칙 예제');
  });
  it('요약이 비면 시각만', () => {
    expect(markLine({ atMs: 65_000, summary: '', actionable: false })).toBe('01:05 · 표시한 순간');
  });
  it('데이터 안내 한 줄은 새 결정을 말한다', () => {
    expect(notesCaption()).toBe(
      '받아쓴 글은 내 계정에만 있어요. 서버의 녹음은 받아쓴 뒤 지웠고 폰 원본은 남아 있어요.',
    );
  });
});

describe('대화방 카드', () => {
  const dated = (id: string, status: LectureItem['status']) => item({ id, status });
  it('과목, 수업 날(서울), 길이, 확인할 일정 건수', () => {
    const v = lectureCardView(row({}), [
      dated('a', 'pending'),
      dated('b', 'pending'),
      dated('c', 'registered'),
      item({ id: 'd', resolvedDate: null, dateCandidates: [], status: 'pending' }),
    ]);
    expect(v).toEqual({
      title: '회로이론 수업 정리',
      sub: '3/4(수) · 1시간 15분',
      countLine: '확인할 일정 2건',
    });
  });
  it('모두 정했거나 일정이 없으면 그 사실을', () => {
    expect(lectureCardView(row({}), [dated('a', 'ignored')]).countLine).toBe(
      '확인할 일정을 모두 정했어요',
    );
    expect(lectureCardView(row({}), []).countLine).toBe('확인할 일정이 없어요');
  });
  it('과목이 없으면 수업 정리만, 끝난 시각이 없으면 길이 없이', () => {
    const v = lectureCardView(row({ courseName: null, endedAt: null }), []);
    expect(v.title).toBe('수업 정리');
    expect(v.sub).toBe('3/4(수)');
  });
});

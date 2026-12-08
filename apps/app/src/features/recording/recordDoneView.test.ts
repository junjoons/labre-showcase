import { describe, expect, it } from 'vitest';
import type { LectureItem, LectureNotes } from '../../data/lecture';
import type { RecordingRow } from '../../data/recordings';
import { splitItems } from './lectureModel';
import {
  doneActions,
  doneChip,
  doneMeta,
  doneProgress,
  doneSections,
  lectureCardTone,
  splitStatusPercent,
} from './recordDoneView';
import { statusLine } from './recordingStatus';

const row = (p: Partial<RecordingRow>): RecordingRow => ({
  id: 'r1',
  courseName: '회로이론',
  startedAt: '2026-03-04T01:30:00.000Z',
  endedAt: '2026-03-04T02:45:00.000Z',
  status: 'ready',
  progress: 100,
  errorCode: null,
  ...p,
});

const item = (p: Partial<LectureItem>): LectureItem => ({
  id: 'i1',
  recordingId: 'r1',
  kind: 'quiz',
  title: '퀴즈',
  quote: '다음 주 월요일에 퀴즈를 보겠습니다.',
  startMs: 1000,
  resolvedDate: '2026-03-09',
  resolvedTime: null,
  dateCandidates: ['2026-03-09'],
  checks: [],
  lmsPreviousYmd: null,
  confidence: 0.9,
  needsConfirmation: false,
  status: 'pending',
  chosenDate: null,
  registeredItemId: null,
  reminderSeq: null,
  reminderError: null,
  ...p,
});

const notes = (p: Partial<LectureNotes> = {}): LectureNotes => ({
  quickReview: ['요약 한 줄'],
  detailedNotes: '## 제목\n- 내용',
  marks: [{ atMs: 60_000, summary: '강조', actionable: false }],
  ...p,
});

describe('doneChip: 위 띠의 짧은 상태 칩', () => {
  it('진행 중이면 상태 글 그대로(받아쓰는 중 n%)', () => {
    const r = row({ status: 'transcribing', progress: 42 });
    expect(doneChip(statusLine(undefined, r), r)).toEqual({
      label: '받아쓰는 중 42%',
      tone: 'progress',
    });
    expect(doneChip(statusLine(undefined, null), null).label).toBe('올리는 중');
  });
  it('끝나면 정리 끝, 실패는 실패, 받아쓰지 않은 끝은 그 사실을 짧게', () => {
    const r = row({});
    expect(doneChip(statusLine(undefined, r), r)).toEqual({ label: '정리 끝', tone: 'done' });
    const f = row({ status: 'failed', errorCode: 'stt_failed' });
    expect(doneChip(statusLine(undefined, f), f)).toEqual({ label: '실패', tone: 'error' });
    const s = row({ status: 'short' });
    expect(doneChip(statusLine(undefined, s), s)).toEqual({
      label: '받아쓰지 않음',
      tone: 'warn',
    });
  });
  it('기다리는 경고(한도·인터넷)는 기다리는 중', () => {
    const c = row({ status: 'uploaded', errorCode: 'stt_cap' });
    expect(doneChip(statusLine(undefined, c), c).label).toBe('기다리는 중');
  });
});

describe('doneProgress: 진행 막대 비율', () => {
  it('받아쓰는 중이면 서버 진행률', () => {
    expect(doneProgress(row({ status: 'transcribing', progress: 42 }), null)).toBe(0.42);
  });
  it('올리는 중이면 올린 조각 비율, 모르면 null', () => {
    expect(doneProgress(null, { sent: 1, total: 4 })).toBe(0.25);
    expect(doneProgress(null, { sent: 0, total: 0 })).toBeNull();
    expect(doneProgress(null, null)).toBeNull();
  });
  it('끝났거나 확인 중이면 막대가 없다', () => {
    expect(doneProgress(row({}), null)).toBeNull();
    expect(doneProgress(row({ status: 'verifying' }), null)).toBeNull();
  });
});

describe('doneMeta: 머리의 날짜·시각·길이 한 줄', () => {
  it('날짜(요일), 시작–끝, 길이', () => {
    const start = new Date(2026, 2, 4, 10, 30).toISOString();
    const end = new Date(2026, 2, 4, 11, 45).toISOString();
    expect(doneMeta(start, end, 75 * 60_000)).toBe('3/4(수) · 10:30–11:45 · 1시간 15분');
  });
  it('모르는 칸은 뺀다', () => {
    expect(doneMeta(null, null, null)).toBe('');
    const start = new Date(2026, 2, 4, 10, 30).toISOString();
    expect(doneMeta(start, null, 0)).toBe('3/4(수) · 10:30');
  });
});

describe('doneSections: 정리 구역 순서와 빈 구역', () => {
  it('요약 → 확인할 일정 → 중요 표시 → 그 밖(일정 아닌 공지, 상세 노트)', () => {
    const split = splitItems([
      item({ id: 'a' }),
      item({ id: 'b', resolvedDate: null, dateCandidates: [] }),
    ]);
    expect(doneSections(notes(), split).map((s) => s.key)).toEqual([
      'summary',
      'schedule',
      'marks',
      'undated',
      'detail',
    ]);
  });
  it('일정이 없으면 구역은 남기고 한 줄 안내, 다른 빈 구역은 제목째 숨긴다', () => {
    const s = doneSections(notes({ quickReview: [], marks: [], detailedNotes: ' ' }), {
      dated: [],
      undated: [],
    });
    expect(s).toEqual([{ key: 'schedule', title: '확인할 일정', empty: '확인할 일정이 없어요' }]);
  });
  it('후보를 아직 못 읽었으면 일정 구역도 없다', () => {
    expect(doneSections(notes(), null).map((x) => x.key)).toEqual(['summary', 'marks', 'detail']);
    expect(doneSections(null, null)).toEqual([]);
  });
});

describe('doneActions: 본문 끝 일반 버튼(지금 있는 행동만, D-247)', () => {
  it('다시 올릴 수 있으면 다시 올리기가 주 버튼, 대화로 돌아가기는 보조', () => {
    const f = row({ status: 'failed', errorCode: 'upload_incomplete' });
    expect(doneActions(statusLine(undefined, f))).toEqual([
      { key: 'retry', title: '다시 올리기', variant: 'primary' },
      { key: 'chat', title: '대화로 돌아가기', variant: 'secondary' },
    ]);
  });
  it('행동이 대화로 돌아가기 하나면 그것이 주 버튼', () => {
    expect(doneActions(statusLine(undefined, row({})))).toEqual([
      { key: 'chat', title: '대화로 돌아가기', variant: 'primary' },
    ]);
  });
});

describe('lectureCardTone: 대화 카드의 건수 줄 표시', () => {
  it('정할 일정이 있으면 check, 다 정했으면 done, 없으면 none', () => {
    expect(lectureCardTone([item({})])).toBe('check');
    expect(lectureCardTone([item({ status: 'registered' })])).toBe('done');
    expect(lectureCardTone([item({ resolvedDate: null, dateCandidates: [] })])).toBe('none');
    expect(lectureCardTone([])).toBe('none');
  });
});

describe('splitStatusPercent: 저장 카드 진행 줄 퍼센트 분리', () => {
  it('올리는 중·받아쓰는 중 퍼센트 숫자를 끝에서 분리한다', () => {
    expect(splitStatusPercent('올리는 중 18%', 18)).toEqual({ head: '올리는 중 ', pct: '18%' });
    expect(splitStatusPercent('받아쓰는 중 42%', 42)).toEqual({
      head: '받아쓰는 중 ',
      pct: '42%',
    });
    expect(splitStatusPercent('올리는 중 0%', 0)).toEqual({ head: '올리는 중 ', pct: '0%' });
    expect(splitStatusPercent('받아쓰는 중 100%', 100)).toEqual({
      head: '받아쓰는 중 ',
      pct: '100%',
    });
  });

  it('percent가 null이거나 끝이 퍼센트가 아니면 원문 그대로 둔다', () => {
    expect(splitStatusPercent('올리는 중', null)).toEqual({ head: '올리는 중', pct: null });
    expect(splitStatusPercent('확인 중', null)).toEqual({ head: '확인 중', pct: null });
    expect(splitStatusPercent('정리 중', null)).toEqual({ head: '정리 중', pct: null });
    expect(splitStatusPercent('올리는 중', 18)).toEqual({ head: '올리는 중', pct: null });
  });
});

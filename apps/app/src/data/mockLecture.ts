// 목 제공자의 수업 정리 샘플: 정리가 끝난 녹음 하나(항목 다섯: 확인 필요, 후보 날짜 둘, LMS와 다름, 날짜 없는 안내, 등록됨)와
// 받아쓰는 중인 녹음 하나. 백엔드 없이 S-10의 모든 상태가 보이게 한다. 날짜는 데이터 기준일(3/4) 안이다.
import type { LectureItem, LectureNotes } from './lecture';
import type { RecordingRow } from './recordings';

export const MOCK_DONE_ID = '<가림:uuid-1>';
export const MOCK_PROGRESS_ID = '<가림:uuid-2>';
/** 정리가 끝났지만 말로 한 일정이 없는 녹음(S-10 '확인할 일정이 없어요' 장면, D-239). */
export const MOCK_QUIET_ID = '<가림:uuid-3>';
/** 정리가 끝난 둘째 샘플 녹음(시안 B+ bp-idle 과목A 행, D-559). */
export const MOCK_PHYSICS_ID = '<가림:uuid-4>';
/** QA 장면용 기기 녹음 id(서버 행 없음, qaRecordScene.ts가 manifest를 만든다): 올리는 중, 올리기 실패. */
export const MOCK_UPLOAD_ID = '<가림:uuid-5>';
export const MOCK_FAIL_ID = '<가림:uuid-6>';

export const MOCK_LECTURE_ROWS: RecordingRow[] = [
  {
    id: MOCK_DONE_ID,
    courseName: '회로이론',
    startedAt: '2026-03-04T01:30:00.000Z',
    endedAt: '2026-03-04T02:45:00.000Z',
    status: 'ready',
    progress: 100,
    errorCode: null,
  },
  {
    id: MOCK_PROGRESS_ID,
    courseName: '전자기학',
    startedAt: '2026-03-04T05:00:00.000Z',
    endedAt: '2026-03-04T06:15:00.000Z',
    status: 'transcribing',
    progress: 42,
    errorCode: null,
  },
  {
    id: MOCK_QUIET_ID,
    courseName: '공학수학',
    startedAt: '2026-03-03T00:00:00.000Z',
    endedAt: '2026-03-03T01:15:00.000Z',
    status: 'ready',
    progress: 100,
    errorCode: null,
  },
  {
    id: MOCK_PHYSICS_ID,
    courseName: '과목A',
    startedAt: '2026-03-02T07:02:00.000Z',
    endedAt: '2026-03-02T08:10:00.000Z',
    status: 'ready',
    progress: 100,
    errorCode: null,
  },
];

type Seed = Omit<LectureItem, 'recordingId'>;

const SEED_ITEMS: Seed[] = [
  {
    id: 'quiz-moved',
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
  },
  {
    id: 'hw-unsure',
    kind: 'assignment',
    title: '회로이론 과제 2',
    quote: '과제 2는 월요일까지 내는 걸로 하죠. 아, 화요일이었나.',
    startMs: (47 * 60 + 18) * 1000,
    resolvedDate: '2026-03-09',
    resolvedTime: null,
    dateCandidates: ['2026-03-09'],
    checks: ['paths_disagree', 'time_unknown'],
    lmsPreviousYmd: null,
    confidence: 0.55,
    needsConfirmation: true,
    status: 'pending',
    chosenDate: null,
    registeredItemId: null,
    reminderSeq: null,
    reminderError: null,
  },
  {
    id: 'quiz-two-dates',
    kind: 'quiz',
    title: '회로이론 중간 점검 퀴즈',
    quote: '다음 주 월요일에 중간 점검 퀴즈를 하겠습니다.',
    startMs: (1 * 3600 + 5 * 60 + 40) * 1000,
    resolvedDate: null,
    resolvedTime: null,
    dateCandidates: ['2026-03-09', '2026-03-16'],
    checks: ['week_boundary', 'time_unknown'],
    lmsPreviousYmd: null,
    confidence: 0.72,
    needsConfirmation: true,
    status: 'pending',
    chosenDate: null,
    registeredItemId: null,
    reminderSeq: null,
    reminderError: null,
  },
  {
    id: 'reading',
    kind: 'notice',
    title: '교재 읽을 범위 안내',
    quote: '다음 시간까지 교재 129쪽부터 읽어 오세요.',
    startMs: (28 * 60 + 9) * 1000,
    resolvedDate: null,
    resolvedTime: null,
    dateCandidates: [],
    checks: [],
    lmsPreviousYmd: null,
    confidence: 0.88,
    needsConfirmation: false,
    status: 'pending',
    chosenDate: null,
    registeredItemId: null,
    reminderSeq: null,
    reminderError: null,
  },
  {
    id: 'exam-registered',
    kind: 'exam',
    title: '회로이론 중간고사',
    quote: '중간고사는 4월 22일 오전 10시 30분입니다.',
    startMs: (6 * 60 + 12) * 1000,
    resolvedDate: '2026-04-22',
    resolvedTime: '10:30',
    dateCandidates: ['2026-04-22'],
    checks: [],
    lmsPreviousYmd: null,
    confidence: 0.96,
    needsConfirmation: false,
    status: 'registered',
    chosenDate: '2026-04-22',
    registeredItemId: 'mock-oral-1',
    reminderSeq: 3,
    reminderError: null,
  },
];

const SEED_NOTES: LectureNotes = {
  quickReview: [
    '키르히호프 전압 법칙은 닫힌 회로의 전압 합이 0이라는 것이에요.',
    '마디 전압법은 기준 마디를 정하고 나머지 마디의 전압을 미지수로 둬요.',
    '다음 시간에는 테브난 등가회로를 다뤄요.',
  ],
  detailedNotes: [
    '## 키르히호프 법칙',
    '- 전압 법칙(KVL): 닫힌 회로를 한 바퀴 돌면 전압 합이 0이에요.',
    '- 전류 법칙(KCL): 한 마디로 들어오는 전류와 나가는 전류의 합이 같아요.',
    '',
    '## 마디 전압법',
    '1. 기준 마디를 하나 정해요.',
    '2. 나머지 마디마다 KCL 식을 세워요.',
    '3. 연립해서 마디 전압을 구해요.',
  ].join('\n'),
  marks: [
    { atMs: (38 * 60 + 5) * 1000, summary: '마디 전압법 예제 풀이 순서', actionable: false },
    { atMs: (41 * 60 + 12) * 1000, summary: '시험에 나온다고 강조한 부분', actionable: true },
  ],
};

export const mockLectureItems = (recordingId: string): LectureItem[] =>
  recordingId === MOCK_QUIET_ID
    ? []
    : SEED_ITEMS.map((s) => ({ ...s, id: `${recordingId}:${s.id}`, recordingId }));

export const mockLectureNotes = (): LectureNotes => ({
  quickReview: [...SEED_NOTES.quickReview],
  detailedNotes: SEED_NOTES.detailedNotes,
  marks: SEED_NOTES.marks.map((m) => ({ ...m })),
});

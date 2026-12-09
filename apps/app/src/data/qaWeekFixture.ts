// QA 빌드(EXPO_PUBLIC_QA=1) 전용. _layout이 정적 분기로 require하므로 일반 번들에는 들어가지 않는다.
// launch arg `-qaWeekFixture proto|empty|noSummary`: 확정 일정 시안의 예시 데이터(기준 시각 2026-12-07 13:45 서울)를 목 제공자로 그린다.
// 이름·학번 같은 개인 값은 넣지 않는다.
import type { ReminderRoutineRow } from '../features/week/reminderWeek';
import { MockProvider, type MockData, type MockSeedItem } from './MockProvider';
import type { Profile } from './types';

export type QaWeekFixture = 'proto' | 'empty' | 'noSummary';

/** 2026-12-07(월) 서울 13:45. 확정 일정 시안 기준 시각. */
export const QA_WEEK_NOW = new Date('2026-12-07T13:45:00+09:00');

/** 이름·학과·학년 없는 고정 프로필(개인 값 없음). */
export const QA_WEEK_PROFILE: Profile = { name: '', department: null, grade: null };

/** 마지막 동기화 시각: 기준일 오늘 서울 09:25. */
export const QA_WEEK_LAST_SYNC = '2026-12-07T09:25:00+09:00';

const PROTO_SEED: readonly MockSeedItem[] = [
  // (가) 지난 미제출 과제
  {
    id: 'qa-wk-overdue-hw3',
    title: '과제3',
    course: '과목D',
    summaryTitle: '과제 3 풀이 올리기',
    summaryWhat: '과제 3 풀이를 파일로 올려요',
    summaryWhere: 'LMS 과제 칸 ‘과제3’',
    ymd: '2026-11-13',
    time: '23:59',
    source: 'LMS',
    itemKind: 'assignment',
    tag: '일반',
    todo: '과제 3 풀이를 파일로 올려요',
    why: '과목D 수강 중 · HY-ON 수강 목록 기준',
    originalUrl: 'https://lms.example.com/calculus2/hw3',
    confidence: 0.97,
  },
  // (나) 오늘 마감 토론
  {
    id: 'qa-wk-today-opioid',
    title: "America's opioid crisis: how prescription drugs sparked a national trauma",
    course: 'Technology and AI: Utopia or Dystopia?',
    summaryTitle: '오피오이드 위기 토론 글 올리기',
    summaryWhat: '주제 글을 읽고 토론 게시판에 내 의견 글을 올려요',
    summaryWhere: 'LMS 토론 게시판',
    ymd: '2026-12-07',
    time: '23:59',
    source: 'LMS',
    itemKind: 'discussion',
    tag: '일반',
    todo: '주제 글을 읽고 토론 게시판에 내 의견 글을 올려요',
    why: 'Technology and AI: Utopia or Dystopia? 수강 중 · HY-ON 수강 목록 기준',
    originalUrl: 'https://lms.example.com/tech-ai/discussion-opioid',
    confidence: 0.97,
  },
  // (다) 이번 주 일정(원제와 정리 제목 같음)
  {
    id: 'qa-wk-week-exam',
    title: '과목A 기말고사',
    course: '과목A',
    summaryTitle: '과목A 기말고사',
    summaryWhat: '기말고사',
    summaryWhere: '1공학관 208호 · 305호 (이름순으로 나뉨)',
    summaryScope: '30–41장 (31·34·40장 빼고)',
    summaryBring: '학생증. 계산기·스마트워치는 못 가져가요',
    ymd: '2026-12-10',
    time: '16:00',
    endTime: '17:10',
    source: '학과',
    tag: '일반',
    todo: '기말고사 응시',
    why: '과목A 수강 중 · 학과 공지 기준',
    originalUrl: 'https://dept.example.com/notice/physics2-final',
    confidence: 0.95,
  },
  // (라) 이번 주 과제(출결 영상 52분)
  {
    id: 'qa-wk-week-video',
    title: '회로이론 15주차 강의 영상',
    course: '회로이론',
    summaryTitle: '15주차 강의 영상 끝까지 보기',
    ymd: '2026-12-11',
    time: '23:59',
    source: 'LMS',
    itemKind: 'video',
    minutes: 52,
    tag: '일반',
    todo: '강의 영상 끝까지 시청 (52분) · 출결 반영',
    why: '회로이론 수강 중 · HY-ON 수강 목록 기준',
    originalUrl: 'https://lms.example.com/circuit/w15',
    confidence: 0.97,
  },
  // (마) 다음 주 과제(인용문 포함)
  {
    id: 'qa-wk-next-capstone',
    title: 'Tech AI - Capstone Group Project',
    course: 'Technology and AI: Utopia or Dystopia?',
    summaryTitle: '팀 발표 PPT와 대본 올리기',
    summaryWhat: '팀 발표 PPT와 발표 대본을 함께 올려요',
    summaryWhere: 'LMS 과제 칸 ‘Capstone Group Project’',
    ymd: '2026-12-14',
    time: '23:59',
    source: 'LMS',
    itemKind: 'assignment',
    tag: '일반',
    todo: '팀 발표 PPT와 발표 대본을 함께 올려요',
    quote: 'Submit: PPT and script to LMS',
    sourceLine: 'HY-ON · Technology and AI: Utopia or Dystopia? 과제 설명',
    why: 'Technology and AI: Utopia or Dystopia? 수강 중 · HY-ON 수강 목록 기준',
    originalUrl: 'https://lms.example.com/tech-ai/capstone',
    confidence: 0.97,
  },
  // (바) 다음 주 과제
  {
    id: 'qa-wk-next-report',
    title: 'Final Project Report',
    course: '과목C',
    summaryTitle: '기말 프로젝트 보고서 올리기',
    ymd: '2026-12-17',
    time: '23:59',
    source: 'LMS',
    itemKind: 'assignment',
    tag: '일반',
    todo: '기말 프로젝트 보고서 제출',
    why: '과목C 수강 중 · HY-ON 수강 목록 기준',
    originalUrl: 'https://lms.example.com/creative-computing/final-report',
    confidence: 0.97,
  },
  // (사) 마감일 없는 과제
  {
    id: 'qa-wk-undated-lab15',
    title: '15주 실습과제',
    course: '과목C',
    summaryTitle: '15주 실습 코드 올리기',
    undated: true,
    source: 'LMS',
    itemKind: 'assignment',
    tag: '일반',
    todo: '15주 실습 코드 제출',
    why: '과목C 수강 중 · HY-ON 수강 목록 기준',
    originalUrl: 'https://lms.example.com/creative-computing/lab15',
    confidence: 0.97,
  },
  // (아) 낸 과제
  {
    id: 'qa-wk-done-lab14',
    title: '14주 실습과제',
    course: '과목C',
    summaryTitle: '14주 실습 코드 올리기',
    ymd: '2026-12-04',
    time: '23:59',
    submitted: true,
    submittedAt: '2026-12-04T14:37:00+09:00',
    source: 'LMS',
    itemKind: 'assignment',
    tag: '일반',
    todo: '14주 실습 코드 제출',
    why: '과목C 수강 중 · HY-ON 수강 목록 기준',
    originalUrl: 'https://lms.example.com/creative-computing/lab14',
    confidence: 0.97,
  },
];

const PROTO_REMINDERS: readonly ReminderRoutineRow[] = [
  // (자) 한 번 알림
  {
    id: 'qa-wk-rem-book',
    seq: 1,
    title: '도서관 책 반납',
    status: 'active',
    trigger_type: 'once',
    run_at: '2026-12-09T18:00:00+09:00',
    rrule: null,
    dtstart_local: null,
    until_at: null,
  },
  // (차) 매주 월요일 09:00 반복 알림(2026-11-02부터 매주)
  {
    id: 'qa-wk-rem-weekly',
    seq: 2,
    title: '과제 확인',
    status: 'active',
    trigger_type: 'recurring',
    run_at: null,
    rrule: 'FREQ=WEEKLY;BYDAY=MO',
    dtstart_local: '2026-11-02T09:00',
    until_at: null,
  },
];

function stripSummary(item: MockSeedItem): MockSeedItem {
  const { summaryTitle: _t, summaryWhat: _w, summaryWhere: _p, ...rest } = item;
  return rest;
}

export const QA_WEEK_PROTO_DATA: MockData = {
  seed: PROTO_SEED.map((item) => ({ ...item })),
  weekReminders: PROTO_REMINDERS,
  lastSync: QA_WEEK_LAST_SYNC,
};

export const QA_WEEK_EMPTY_DATA: MockData = {
  seed: [],
  weekReminders: [],
  lastSync: null,
};

export const QA_WEEK_NO_SUMMARY_DATA: MockData = {
  seed: PROTO_SEED.map(stripSummary),
  weekReminders: PROTO_REMINDERS,
  lastSync: QA_WEEK_LAST_SYNC,
};

/** launch arg `-qaWeekFixture proto|empty|noSummary` 를 읽는다. 없거나 다른 값이면 null. */
export function readQaWeekFixture(get: (key: string) => unknown): QaWeekFixture | null {
  const v = get('qaWeekFixture');
  return v === 'proto' || v === 'empty' || v === 'noSummary' ? v : null;
}

/** 픽스처 이름에 맞는 목 데이터. */
export function qaWeekData(fixture: QaWeekFixture): MockData {
  if (fixture === 'empty') return QA_WEEK_EMPTY_DATA;
  if (fixture === 'noSummary') return QA_WEEK_NO_SUMMARY_DATA;
  return QA_WEEK_PROTO_DATA;
}

/** 기준 시각(2026-12-07 13:45 서울)과 선택 픽스처 데이터로 묶은 MockProvider. */
export function createQaWeekProvider(fixture: QaWeekFixture): MockProvider {
  return new MockProvider({ now: () => QA_WEEK_NOW }, QA_WEEK_PROFILE, qaWeekData(fixture));
}

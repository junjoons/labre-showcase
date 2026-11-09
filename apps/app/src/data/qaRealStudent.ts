// QA 빌드(EXPO_PUBLIC_QA=1) 전용. _layout이 정적 분기로 require하므로 일반 번들에는 들어가지 않는다.
// launch arg `-qaRealStudent 1`: 로그인한 실학생처럼 이름·학과·학년이 없고, 지난 마감이 섞인 한 주를 목 제공자로 그린다.
// 실제 학생 데이터는 없다(제목은 일반 과목명).
import type { DeadlineItem, Profile } from './types';
import type { MockData } from './MockProvider';

/** 2026-03-04(수) 서울 오후 2시. 이번 주는 3/2~3/8. */
export const REAL_STUDENT_NOW = new Date('2026-03-04T14:00:00+09:00');

export const REAL_STUDENT_PROFILE: Profile = { name: '', department: null, grade: null };

const item = (
  id: string,
  title: string,
  ymd: string,
  time: string,
  itemKind?: DeadlineItem['itemKind'],
  extra: Partial<DeadlineItem> = {},
): DeadlineItem => ({
  id,
  title,
  ymd,
  time,
  source: 'LMS',
  tag: '일반',
  todo: '',
  ...(itemKind ? { itemKind } : {}),
  why: 'HY-ON 수강 목록 기준',
  originalUrl: 'https://lms.example.com/item',
  confidence: 0.97,
  ...extra,
});

export const REAL_STUDENT_DATA: MockData = {
  seed: [
    item('r-past', '자료구조 3주차 강의 영상', '2026-03-03', '23:59', 'video'),
    item('r-today-past', '선형대수 퀴즈 1', '2026-03-04', '10:00'),
    // D-74: 과제·토론·열리는 날이 미래인 과제(가짜 값)
    item('r-today', '회로이론 토론 참여', '2026-03-04', '23:59', 'discussion'),
    item('r-tmrw-a', '전자기학 과제 1', '2026-03-05', '10:00', 'assignment'),
    item('r-tmrw-b', '일반물리 2주차 강의 영상', '2026-03-05', '23:59', 'video', { minutes: 52 }),
    item('r-fri', '자료구조 과제 2', '2026-03-06', '17:00', 'assignment', {
      opensAt: '2026-03-05T00:00:00+09:00',
    }),
    item('r-next', '선형대수 퀴즈 2', '2026-03-10', '10:00'),
  ],
  // 서울 오늘 오전 10:30
  lastSync: '2026-03-04T01:30:00Z',
  oral: [],
};

/** launch arg가 켜져 있으면 true. */
export function readQaRealStudent(get: (key: string) => unknown): boolean {
  return String(get('qaRealStudent')) === '1';
}

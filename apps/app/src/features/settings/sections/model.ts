import type { ThemeMode } from '../../../theme';

export const THEME_MODES: ThemeMode[] = ['auto', 'light', 'dark'];
export const THEME_LABELS = ['자동', '라이트', '다크'];

export const themeIndex = (m: ThemeMode) => THEME_MODES.indexOf(m);
export const themeAt = (i: number): ThemeMode => THEME_MODES[i] ?? 'auto';

// 조용한 시간은 고정이라 값도 상수 하나뿐이다.
export const QUIET_HOURS = '21:00 – 08:00 (고정)';

export type SourceId = 'calendar' | 'dept' | 'academic';

export const SOURCES: { id: SourceId; name: string; checked: string }[] = [
  { id: 'calendar', name: 'HY-ON 캘린더', checked: '오늘 06:00 확인' },
  { id: 'dept', name: '학과 공지 · 융합전자공학부', checked: '오늘 07:10 확인' },
  { id: 'academic', name: '학사 공지 · 본교', checked: '오늘 07:10 확인' },
];

export const sourceStatus = (s: { checked: string }, on: boolean) =>
  on ? `연결됨 · ${s.checked}` : '연결 안 됨';

export const INTERESTS = ['장학금', '공모전·대외활동', '학생회 공지', '취업·인턴'];

export function subscriptionLine(cancelled: boolean) {
  return cancelled ? '해지됨 · 4월 1일까지 이용' : '월 [금액 가림] · 다음 결제 4월 2일';
}

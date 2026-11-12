import type { ThemeMode } from '../../../theme';

export const THEME_MODES: ThemeMode[] = ['auto', 'light', 'dark'];
export const THEME_LABELS = ['자동', '라이트', '다크'];

export const themeIndex = (m: ThemeMode) => THEME_MODES.indexOf(m);
export const themeAt = (i: number): ThemeMode => THEME_MODES[i] ?? 'auto';

// 조용한 시간은 고정이라 값도 상수 하나뿐이다.
export const QUIET_HOURS = '21:00 – 08:00 (고정)';

/** 연결된 데이터는 실제로 있는 HY-ON LMS 동기화 한 줄뿐이다. time은 "오늘 06:00", 없으면 null, 읽는 중이면 undefined. */
export function lmsSyncRow(time: string | null | undefined): { name: string; value: string } {
  return {
    name: 'HY-ON LMS',
    value: time === undefined ? '' : time ? `마지막 동기화 ${time}` : '아직 동기화 전',
  };
}

/** 체험 계정은 학교 연결·금고 줄을 숨기고 설명 한 줄만 보인다. 프로필을 읽기 전(null)은 평소 화면. */
export const settingsConnectMode = (p: { demo?: boolean } | null): 'school' | 'demo' =>
  p?.demo === true ? 'demo' : 'school';

export const INTERESTS = ['장학금', '공모전·대외활동', '학생회 공지', '취업·인턴'];

export function subscriptionLine(cancelled: boolean) {
  return cancelled ? '해지됨 · 4월 1일까지 이용' : '월 [금액 가림] · 다음 결제 4월 2일';
}

const NEUTRAL_NAME = '학생';

/** 프로필 카드 표시. 이름이 없으면 중립 문구, 학과·학년은 있는 값만 '·'로 잇는다. 불러오기 전(null)은 비운다. */
export function profileView(
  p: { name: string; department: string | null; grade: number | null } | null,
): {
  name: string;
  initial: string;
  line: string;
} {
  if (!p) return { name: '', initial: '', line: '' };
  const name = p.name.trim() || NEUTRAL_NAME;
  const line = [
    (p.department ?? '').trim(),
    p.grade !== null && p.grade > 0 ? `${p.grade}학년` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return { name, initial: name.slice(0, 1), line };
}

/** 설정 묶음 순서(시안 v3). 연결과 보안, 알림, 내 정보(기억), 관심 항목, 화면, 지금 있는 그 밖의 묶음, 내 데이터 지우기 */
export const SETTINGS_GROUP_ORDER = [
  'profile',
  'connect',
  'notify',
  'memory',
  'interests',
  'display',
  'permissions',
  'usage',
  'aiShare',
  'tester',
  'subscription',
  'account',
  'erase',
] as const;
export type SettingsGroup = (typeof SETTINGS_GROUP_ORDER)[number];

/** 기억 행 보조 문구. 수를 모르면(불러오기 전·실패) 없음 */
export const memoryHint = (n: number | null): string | undefined =>
  n === null ? undefined : `${n}개`;

/** 알림 루틴 행 보조 문구. 켜진 루틴 수를 모르면 없음 */
export const routinesHint = (on: number | null): string | undefined =>
  on === null ? undefined : `켜짐 ${on}개`;

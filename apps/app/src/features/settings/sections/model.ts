import type { IconName } from '../../../components/icons';
import type { ThemeMode } from '../../../theme';
import type { VaultItemRecord } from '../../../data/vault';
import { ACCOUNTS_TITLE } from '../../accounts/accountsCopy';
import { settingsRowView, type SettingsRowView } from '../../accounts/accountsListModel';
import type { AccountItemInput } from '../../accounts/accountStatus';
import { schoolAccountStatus } from '../../vault/schoolAccount';

export const THEME_MODES: ThemeMode[] = ['auto', 'light', 'dark'];
export const THEME_LABELS = ['자동', '라이트', '다크'];

export const themeIndex = (m: ThemeMode) => THEME_MODES.indexOf(m);
export const themeAt = (i: number): ThemeMode => THEME_MODES[i] ?? 'auto';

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

const NEUTRAL_NAME = '학생';

/**
 * 프로필 표시. 이름이 없으면 중립 문구(named false: 작은 아바타), 학과·학년은 있는 값만 '·'로 잇는다.
 * 불러오기 전(null)은 비운다.
 */
export function profileView(
  p: { name: string; department: string | null; grade: number | null } | null,
): {
  name: string;
  initial: string;
  line: string;
  named: boolean;
} {
  if (!p) return { name: '', initial: '', line: '', named: true };
  const named = p.name.trim() !== '';
  const name = named ? p.name.trim() : NEUTRAL_NAME;
  const line = [
    (p.department ?? '').trim(),
    p.grade !== null && p.grade > 0 ? `${p.grade}학년` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return { name, initial: name.slice(0, 1), line, named };
}

/**
 * 설정 묶음 순서(D-259 시안 settings-v1). 프로필, 오늘 사용량, 연결과 보안, 알림과 기억, 화면, 데이터, 테스트, 계정.
 * D-250: 실제 동작이 없던 관심 항목·행동 허용 범위·일일 사용량·구독 묶음은 뺐다(DECISIONS 'D-250 테스터 배포 전 정리').
 * D-252: 실제 숫자를 읽는 '오늘 사용량' 카드를 프로필 바로 아래에 둔다. D-259: 내 데이터 모두 삭제는 계정 묶음 안 빨간 줄.
 */
export const SETTINGS_GROUP_ORDER = [
  'profile',
  'usage',
  'connect',
  'notifyMemory',
  'display',
  'data',
  'tester',
  'account',
] as const;
export type SettingsGroup = (typeof SETTINGS_GROUP_ORDER)[number];

type RowSpec = { label: string; icon: IconName };

/**
 * 묶음별 줄 이름과 선 아이콘. 지금 동작하는 줄만 둔다. 설정 첫 화면은 누를 수 없는 정보 줄도 아이콘이 있다(시안 표 '줄').
 * demo는 체험 계정일 때 connect 대신 그린다. tester는 의견 링크가 없으면 첫 줄을 빼고 그린다.
 */
export const SETTINGS_ROWS = {
  connect: [
    { label: 'HY-ON LMS', icon: 'book-open' },
    { label: ACCOUNTS_TITLE, icon: 'lock' },
  ],
  demo: [{ label: '체험 자료로 보는 중', icon: 'info' }],
  notifyMemory: [
    { label: '알림 루틴', icon: 'bell' },
    { label: 'Labre가 기억하는 것', icon: 'sparkles' },
  ],
  display: [{ label: '테마', icon: 'contrast' }],
  data: [{ label: 'AI 데이터 공유', icon: 'cloud' }],
  tester: [
    { label: '의견 보내기', icon: 'message-square' },
    { label: '테스트 안내 다시 보기', icon: 'info' },
  ],
  account: [
    { label: '로그아웃', icon: 'log-out' },
    { label: '내 데이터 모두 삭제', icon: 'trash' },
  ],
} as const satisfies Record<string, readonly RowSpec[]>;

/** 체험 모드 묶음 아래 설명(시안). */
export const DEMO_NOTE = '학교 연결과 금고는 쓰지 않아요.';

/** AI 데이터 공유 묶음 아래 설명. 켜짐·꺼짐에 따라 바뀐다(시안). */
export const aiShareNote = (on: boolean): string =>
  on
    ? '켜 두면 대화와 작업은 Anthropic(Claude)이, 웹 페이지 조작은 클라우드 브라우저(Kernel, 미국)가 처리해요.'
    : '꺼져 있어요. Labre가 새 작업을 보내지 않아요.';

/** 기억 행 보조 문구. 0개면 '없음', 수를 모르면(불러오기 전·실패) 보조 문구 없음 */
export const memoryHint = (n: number | null): string | undefined =>
  n === null ? undefined : n === 0 ? '없음' : `${n}개`;

/** 알림 루틴 행 보조 문구. 켜진 루틴 수를 모르면 없음 */
export const routinesHint = (on: number | null): string | undefined =>
  on === null ? undefined : `켜짐 ${on}개`;

/**
 * 금고 행 보조 문구(D-263). 이미 읽는 금고 목록으로만 정한다. 목록을 모르면(잠김·읽기 전·실패) 보조 문구 없음.
 * 워커가 쓸 수 있는 한양대 계정이 있으면 '연결됨', 없거나 잘못 넣었으면 '학교 계정 넣기'.
 */
export const vaultHint = (items: VaultItemRecord[] | null): string | undefined =>
  items === null
    ? undefined
    : schoolAccountStatus(items) === 'connected'
      ? '연결됨'
      : '학교 계정 넣기';

export interface AccountsRowContext {
  hints?: Record<string, string>;
  stoppedAt?: string | null;
  nowMs: number;
}

export interface AccountsRowView {
  text: string | undefined;
  tone: SettingsRowView['tone'];
  siteKeys: SettingsRowView['siteKeys'];
}

/**
 * 설정 '연결된 계정' 줄 표시(D-616). D-610의 settingsRowView에 위임한다.
 * 목록을 읽지 못했거나 금고가 묶이지 않았으면(null) 보조 글과 아이콘 줄이 없다.
 */
export function accountsRowView(
  items: readonly AccountItemInput[] | null,
  ctx: AccountsRowContext,
): AccountsRowView {
  if (items === null) return { text: undefined, tone: 'secondary', siteKeys: [] };
  return settingsRowView({
    items: [...items],
    stoppedAt: ctx.stoppedAt ?? null,
    nowMs: ctx.nowMs,
  });
}

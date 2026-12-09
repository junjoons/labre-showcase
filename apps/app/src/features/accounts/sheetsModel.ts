import {
  ACCOUNT_SITES,
  siteKeySchema,
  type AccountSiteKey,
} from '../../../../../packages/shared/src/account-sites';
import { RADIUS, SPACE } from '../../theme/tokens';
import { BTN_CHANGE_PW, BTN_CONNECTING } from './accountsCopy';
import { PARTS_METRICS } from './partsModel';

/** 시트 공용 수치 기준(시안 C3·C4·D1·D3). theme 기존 토큰은 그대로 잇는다. */
export const SHEET_METRICS = {
  outerMargin: SPACE.s,
  radius: RADIUS.sheet,
  padTop: 10,
  padX: 22,
  padBottom: 30,
  grabWidth: 36,
  grabHeight: 5,
  grabRadius: 3,
  grabBottom: 14,
  iconBoxSize: 48,
  iconBoxRadius: 16,
  iconSize: 24,
  iconBottom: SPACE.m,
  descTop: 6,
  descLineHeight: 22,
  bodyTop: SPACE.l,
  actionsTop: SPACE.xl,
  actionsGap: SPACE.s,
  ghostButtonHeight: PARTS_METRICS.textActionMinHeight,
  codeCols: 4,
  codeCellHeight: 44,
  codeCellRadius: 10,
  codeCellGap: SPACE.s,
  codeFontSize: 20,
  codeLetterSpacing: 1,
  stopListGap: 10,
  stopItemGap: 10,
  stopItemIconSize: 18,
} as const;

export const RECOVERY_SHEET_TITLE = '복구 코드를 한 번만 보여 드려요';
export const RECOVERY_SHEET_DESC =
  '새 휴대폰에서 iCloud 키체인이 꺼져 있을 때 이 코드로 금고를 되살려요. Labre도 이 코드를 몰라요.';
export const RECOVERY_SHEET_NOTE =
  '잃어버려도 아이디·비밀번호를 다시 넣으면 돼요. 사진·메모 앱보다 종이에 적어 두세요.';
export const BTN_RECOVERY_ACK = '적어 뒀어요';
export const BTN_RECOVERY_LATER = '나중에 만들게요';

export const CHANGE_PW_TITLE = '새 비밀번호';
export const CHANGE_PW_FIELD_LABEL = '새 비밀번호';
export const CHANGE_PW_NOTE = '아이디는 그대로 둬요. 바꾸면 Labre가 새 비밀번호로 로그인해요.';

export const STOP_ALL_SHEET_TITLE = '모든 자동 로그인을 멈출까요?';
export const STOP_ALL_BULLETS = [
  { icon: 'check', tone: 'ok', text: '저장한 아이디·비밀번호는 그대로예요' },
  { icon: 'circle-pause', tone: 'neutral', text: 'Labre는 계정을 쓸 때마다 물어봐요' },
  { icon: 'x', tone: 'danger', text: '이미 나간 자동 로그인 허락도 바로 못 써요' },
] as const;
export const STOP_ALL_TIP = '휴대폰을 잃어버렸다면 학교 비밀번호부터 바꾸세요.';
export const BTN_STOP_ALL_CONFIRM = '모두 멈추기';
export const BTN_STOPPING = '멈추는 중…';
export const BTN_CANCEL = '취소';

export const DELETE_SITE_LOSS: Record<AccountSiteKey | 'custom', string> = {
  hanyang: '과제·공지를 읽지',
  naver: '메일·카페를 확인하지',
  google: '지메일·드라이브를 찾지',
  custom: '이 사이트에서 하던 일을',
};
export const BTN_DELETE_CONFIRM = '끊고 지우기';
export const BTN_DELETING = '지우는 중…';

export const RESTORE_SHEET_TITLE = '복구 코드로 되살리기';
export const RESTORE_SHEET_DESC =
  '이 휴대폰에는 금고 키가 없어요. 처음 연결할 때 적어 둔 복구 코드를 넣어 주세요.';
export const RESTORE_FIELD_LABEL = '복구 코드';
export const BTN_RESTORE = '되살리기';
export const BTN_RESTORE_LOST = '코드를 잃어버렸어요';
export const BTN_CLOSE = '닫기';
export const RESTORE_LOST_NOTE =
  '복구 코드를 잃었다면 아이디·비밀번호를 다시 넣어 새로 연결하면 돼요. 그래도 막히면 iCloud 키체인을 켜 보세요.';

export interface RecoveryCodeLayout {
  groups: string[];
  columns: number;
  rows: number;
  grid: string[][];
}

export interface SheetPrimaryButtonState {
  label: string;
  disabled: boolean;
  busy: boolean;
}

/**
 * 복구 코드를 4글자 묶음 배열로 나눈다.
 * 하이픈(-)이 있으면 하이픈 기준으로 자르고, 없으면 공백을 빼고 4글자씩 자른다. 빈 글이면 [].
 */
export function groupRecoveryCode(code: string): string[] {
  const trimmed = code.trim();
  if (trimmed.length === 0) return [];
  if (trimmed.includes('-')) {
    return trimmed
      .split('-')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
  }
  const compact = trimmed.replace(/\s+/g, '');
  if (compact.length === 0) return [];
  const groups: string[] = [];
  for (let i = 0; i < compact.length; i += 4) {
    groups.push(compact.slice(i, i + 4));
  }
  return groups;
}

/** 복구 코드 묶음을 지정한 열 수(기본 4열)의 행 격자로 계산한다. */
export function recoveryCodeLayout(
  codeOrGroups: string | readonly string[],
  columns: number = SHEET_METRICS.codeCols,
): RecoveryCodeLayout {
  const safeCols = Math.max(1, Math.floor(columns));
  const groups =
    typeof codeOrGroups === 'string' ? groupRecoveryCode(codeOrGroups) : [...codeOrGroups];
  const rows = groups.length === 0 ? 0 : Math.ceil(groups.length / safeCols);
  const grid: string[][] = [];
  for (let r = 0; r < rows; r += 1) {
    grid.push(groups.slice(r * safeCols, (r + 1) * safeCols));
  }
  return { groups, columns: safeCols, rows, grid };
}

/** 코드 칸 묶음의 접근성 라벨. 코드 문자열을 넣지 않고 묶음 수만 말한다. */
export function recoveryGridAccessibilityLabel(groupCount: number): string {
  return groupCount > 0 ? `복구 코드 ${groupCount}묶음` : '복구 코드';
}

/** DeleteSheet에 siteKey가 빠졌을 때 siteName으로 목록 사이트를 맞춘다. */
export function resolveDeleteSiteKey(
  siteKey: AccountSiteKey | 'custom' | undefined,
  siteName: string,
): AccountSiteKey | 'custom' {
  if (siteKey) return siteKey;
  const trimmed = siteName.trim();
  const matched = siteKeySchema.options.find((key) => ACCOUNT_SITES[key].label === trimmed);
  return matched ?? 'custom';
}

/** 연결 끊고 지우기 시트 제목. */
export function deleteTitle(siteName: string): string {
  return `${siteName} 연결을 끊을까요?`;
}

/** 사이트별 연결 끊고 지우기 시트 설명. */
export function deleteDescription(siteKey: AccountSiteKey | 'custom', _name?: string): string {
  const phrase = DELETE_SITE_LOSS[siteKey] ?? DELETE_SITE_LOSS.custom;
  return `금고에서 아이디·비밀번호를 지워요. 끊으면 Labre가 ${phrase} 못 하고, 다시 쓰려면 새로 넣어야 해요.`;
}

/** 복구 코드 되살리기 시트 설명('코드를 잃어버렸어요' 펼침 포함). */
export function restoreDescription(lostOpen: boolean): string {
  return lostOpen ? `${RESTORE_SHEET_DESC}\n\n${RESTORE_LOST_NOTE}` : RESTORE_SHEET_DESC;
}

/** 비밀번호 바꾸기 시트 주 단추 상태. */
export function changePasswordButtonState(input: {
  valid: boolean;
  saving: boolean;
}): SheetPrimaryButtonState {
  return {
    label: input.saving ? BTN_CONNECTING : BTN_CHANGE_PW,
    disabled: input.saving || !input.valid,
    busy: input.saving,
  };
}

/** 모든 자동 로그인 멈추기 확인 시트 주 단추 상태. */
export function stopAllButtonState(input: { busy: boolean }): SheetPrimaryButtonState {
  return {
    label: input.busy ? BTN_STOPPING : BTN_STOP_ALL_CONFIRM,
    disabled: input.busy,
    busy: input.busy,
  };
}

/** 연결 끊고 지우기 확인 시트 주 단추 상태. */
export function deleteButtonState(input: { busy: boolean }): SheetPrimaryButtonState {
  return {
    label: input.busy ? BTN_DELETING : BTN_DELETE_CONFIRM,
    disabled: input.busy,
    busy: input.busy,
  };
}

/** 복구 코드 되살리기 시트 주 단추 상태. */
export function restoreButtonState(input: {
  valid: boolean;
  saving: boolean;
}): SheetPrimaryButtonState {
  return {
    label: input.saving ? BTN_CONNECTING : BTN_RESTORE,
    disabled: input.saving || !input.valid,
    busy: input.saving,
  };
}

/** 오류 문자열 정리(빈 글이면 null). */
export function normalizeSheetError(error?: string | null): string | null {
  const trimmed = error?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

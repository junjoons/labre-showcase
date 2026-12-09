import {
  ACCOUNT_SITES,
  type AccountSiteKey,
} from '../../../../../packages/shared/src/account-sites';
import { BUTTON_H } from '../../components/display/partStyles';
import { TOUCH_MIN, type TagTone } from '../../components/display/tagTone';
import { RADIUS, SPACE } from '../../theme/tokens';

export type StatusTone = TagTone | 'accent';
export type BiometricKind = 'face' | 'finger';

/** 연결된 계정 공용 조각의 수치 기준. theme 기존 토큰은 그대로 잇고 없는 값만 여기서 정한다. */
export const PARTS_METRICS = {
  buttonHeight: BUTTON_H,
  rowMinHeight: 66,
  loginRowMinHeight: 62,
  tagHeight: 26,
  actionHeight: 28,
  addCircleSize: 34,
  textActionMinHeight: TOUCH_MIN,
  toastHeight: 40,

  cardRadius: RADIUS.card,
  bandRadius: RADIUS.row,
  lockLineRadius: 16,
  toastRadius: 20,
  capsuleRadius: RADIUS.capsule,

  screenX: SPACE.screenX,
  cardRowX: 14,
  rowIconGap: SPACE.m,
  rowSepInset: 68,
  cardRowSepInset: 62,
  loginRowSepInset: 52,

  chevronSlotWidth: 18,
  chevronIconSize: 16,

  sectionTop: 26,
  sectionBottom: SPACE.s,

  lockLinePadTop: 11,
  lockLinePadRight: SPACE.m,
  lockLinePadBottom: 11,
  lockLinePadLeft: 14,
  lockIconSize: 18,

  fineNoteTop: 10,
  fineNoteIconGap: 6,
  fineNoteIconSize: 15,

  bandMarginX: SPACE.l,
  bandPadY: 14,
  bandPadX: SPACE.l,
  bandActionTop: SPACE.m,

  groupCardPad: SPACE.l,

  loginRowIconSize: 22,
  loginRowIconGap: 14,

  toastTop: 60,
  toastIconSize: 18,

  actionPadX: 10,
  actionIconSize: 14,
  actionIconGap: SPACE.xs,

  addIconSize: 18,
  primaryBiometricSize: 20,

  pressOpacity: 0.7,
  busyOpacity: 0.88,

  siteStackOverlap: -7,
  siteStackBorderWidth: 2,
  siteStackMax: 4,
} as const;

export const SITE_ICON_SIZES = {
  s: { size: 26, radius: 8, fontSize: 13, iconSize: 15 },
  list: { size: 36, radius: 10, fontSize: 18, iconSize: 20 },
  m: { size: 44, radius: 12, fontSize: 22, iconSize: 24 },
  l: { size: 68, radius: 19, fontSize: 34, iconSize: 36 },
} as const;

export type SiteIconSize = keyof typeof SITE_ICON_SIZES;

export type AccountRowRight =
  | { kind: 'tag'; tone: StatusTone; text: string }
  | { kind: 'action'; label: string; biometric?: BiometricKind; onPress: () => void }
  | { kind: 'add' }
  | { kind: 'text'; text: string };

export interface RowRightSlot {
  chevronSlotWidth: number;
  align: 'right';
  centerLine: true;
  kind: AccountRowRight['kind'] | 'none';
  minHeight?: number;
  growsLeft: boolean;
}

/**
 * 목록 줄 오른쪽 열 규칙: 모든 줄의 맨 오른쪽에 너비 18의 쉐브론 자리를 두고
 * 딱지·다시 켜기 단추·+·텍스트는 그 바로 왼쪽에서 오른쪽 맞춤·세로 가운데 정렬된다.
 */
export function rowRightSlot(right?: AccountRowRight): RowRightSlot {
  const kind = right?.kind ?? 'none';
  const minHeight =
    kind === 'tag'
      ? PARTS_METRICS.tagHeight
      : kind === 'action'
        ? PARTS_METRICS.actionHeight
        : kind === 'add'
          ? PARTS_METRICS.addCircleSize
          : undefined;
  return {
    chevronSlotWidth: PARTS_METRICS.chevronSlotWidth,
    align: 'right',
    centerLine: true,
    kind,
    minHeight,
    growsLeft: kind === 'action',
  };
}

/** 줄 전체 접근성 한 문장: '<제목>, <딱지 글>, <보조 글>' (비어 있는 칸은 뺀다). */
export function rowAccessibility(input: { title: string; tagText?: string; sub?: string }): string {
  return [input.title, input.tagText, input.sub]
    .map((s) => s?.trim() ?? '')
    .filter((s) => s.length > 0)
    .join(', ');
}

/** 버튼 줄의 accessibilityValue.text: '<딱지 글> <보조 글>' (둘 다 비면 undefined). */
export function rowAccessibilityValue(input: {
  tagText?: string;
  sub?: string;
}): string | undefined {
  const parts = [input.tagText, input.sub].map((s) => s?.trim() ?? '').filter((s) => s.length > 0);
  return parts.length > 0 ? parts.join(' ') : undefined;
}

/** 오른쪽 '다시 켜기' 별도 단추의 접근성 이름. */
export function reenableActionLabel(siteName: string): string {
  return `${siteName} 자동 로그인 다시 켜기`;
}

/** 사이트 아이콘 칸에 표시할 글자. 선 아이콘(한양대 졸업모자)을 쓰는 사이트는 null. */
export function siteGlyphLetter(site: AccountSiteKey | 'custom', label?: string): string | null {
  if (site === 'hanyang') return null;
  if (site !== 'custom') {
    const iconKey = ACCOUNT_SITES[site].iconKey;
    if (iconKey.startsWith('letter:')) return iconKey.slice('letter:'.length);
    const fallback = (label ?? ACCOUNT_SITES[site].label).trim();
    return fallback.length > 0 ? fallback[0]!.toUpperCase() : '?';
  }
  const cleaned = (label ?? '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '');
  return cleaned.length > 0 ? cleaned[0]!.toUpperCase() : '?';
}

/** 겹침 줄(SiteStack)에 그릴 사이트 키 목록(최대 4개). */
export function siteStackSlice(
  sites: readonly (AccountSiteKey | 'custom')[],
): (AccountSiteKey | 'custom')[] {
  return sites.slice(0, PARTS_METRICS.siteStackMax);
}

// 말풍선 안 구분 칩(D-194)의 순수 판단. 그리기는 SectionChip.tsx.
import { CHIPS, type ChipKey } from '../../../../../packages/shared/src/templates/chips';
import type { IconName } from '../../components/icons';
import type { AppTheme } from '../../theme/appColors';

const ICONS: Record<ChipKey, IconName> = {
  assignment: 'file-text',
  discussion: 'messages-square',
  video: 'clapperboard',
  other: 'list-checks',
  notice: 'megaphone',
  attendance: 'user-check',
  overdue: 'alarm-clock',
  today: 'calendar',
  tomorrow: 'calendar',
  later: 'calendar',
  next: 'calendar',
  course: 'book-open',
};

export const sectionChipIcon = (key: ChipKey): IconName => ICONS[key];

/** 종류 = 강조 옅은 바탕, 과목·때 = 면 바탕(과목마다 같은 색), 지난 마감 = D-day 색 */
export function sectionChipColors(
  key: ChipKey,
  c: AppTheme,
): { bg: string; fg: string; icon: string } {
  if (key === 'overdue') return { bg: c.ddBg, fg: c.ddFg, icon: c.ddFg };
  if (CHIPS[key].group === 'kind')
    return { bg: c.accentSoft, fg: c.accentText, icon: c.accentText };
  return { bg: c.surface, fg: c.fg, icon: c.fg2 };
}

export function sectionChipLabel(label: string, count: number | null) {
  return count
    ? { a11y: `${label}, ${count}개`, count: ` ${count}개` }
    : { a11y: label, count: '' };
}

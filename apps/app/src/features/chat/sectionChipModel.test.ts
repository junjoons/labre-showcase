import { describe, expect, it } from 'vitest';
import { CHIPS, type ChipKey } from '../../../../../packages/shared/src/templates/chips';
import { APP_LIGHT } from '../../theme/appColors';
import { sectionChipColors, sectionChipIcon, sectionChipLabel } from './sectionChipModel';

describe('sectionChipIcon(칩 선 아이콘)', () => {
  it('종류·과목·때마다 Lucide 아이콘, 때는 달력, 지난 마감은 자명종', () => {
    expect(sectionChipIcon('assignment')).toBe('file-text');
    expect(sectionChipIcon('video')).toBe('clapperboard');
    expect(sectionChipIcon('discussion')).toBe('messages-square');
    expect(sectionChipIcon('other')).toBe('list-checks');
    expect(sectionChipIcon('notice')).toBe('megaphone');
    expect(sectionChipIcon('attendance')).toBe('user-check');
    expect(sectionChipIcon('course')).toBe('book-open');
    expect(sectionChipIcon('overdue')).toBe('alarm-clock');
    for (const k of ['today', 'tomorrow', 'later', 'next'] as const)
      expect(sectionChipIcon(k)).toBe('calendar');
  });
});

describe('sectionChipColors(칩 색)', () => {
  const c = APP_LIGHT;
  it('종류는 강조 옅은 바탕 + 강조 글자·아이콘', () => {
    expect(sectionChipColors('assignment', c)).toEqual({
      bg: c.accentSoft,
      fg: c.accentText,
      icon: c.accentText,
    });
  });
  it('과목·때는 면 바탕 + 주 글자 + 보조 아이콘, 과목마다 다른 색은 없다', () => {
    expect(sectionChipColors('course', c)).toEqual({ bg: c.surface, fg: c.fg, icon: c.fg2 });
    expect(sectionChipColors('today', c)).toEqual({ bg: c.surface, fg: c.fg, icon: c.fg2 });
  });
  it('지난 마감은 D-day 색', () => {
    expect(sectionChipColors('overdue', c)).toEqual({ bg: c.ddBg, fg: c.ddFg, icon: c.ddFg });
  });
  it('모든 키에 색이 있다', () => {
    for (const k of Object.keys(CHIPS) as ChipKey[])
      expect(sectionChipColors(k, c).bg).toBeTruthy();
  });
});

describe('sectionChipLabel(읽기·개수)', () => {
  it("VoiceOver는 '과제, 3개', 개수 없으면 이름만", () => {
    expect(sectionChipLabel('과제', 3)).toEqual({ a11y: '과제, 3개', count: ' 3개' });
    expect(sectionChipLabel('회로이론', null)).toEqual({ a11y: '회로이론', count: '' });
  });
});

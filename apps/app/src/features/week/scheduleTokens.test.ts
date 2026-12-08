import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { APP_DARK, APP_LIGHT } from '../../theme/appColors';
import { KIND_COLORS, KIND_ICON, ROW_TOKENS, SCHEDULE_COLORS, TILE } from './scheduleTokens';

const read = (f: string) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');

describe('KIND_COLORS(D-520 시안 색 고정)', () => {
  it('밝게(light) 종류 색은 시안 값과 글자 그대로 같다', () => {
    expect(KIND_COLORS.light).toEqual({
      assignment: { fg: '#2B62C9', bg: '#E8EFFC' },
      discussion: { fg: '#7343C9', bg: '#F1EBFD' },
      event: { fg: '#0B6A51', bg: '#E4F3EC' },
      reminder: { fg: '#4E4E55', bg: 'rgba(118,118,128,0.12)' },
    });
  });

  it('어둡게(dark) 종류 색은 시안 값과 글자 그대로 같다', () => {
    expect(KIND_COLORS.dark).toEqual({
      assignment: { fg: '#8DB6FF', bg: 'rgba(120,165,255,0.18)' },
      discussion: { fg: '#C2A8FF', bg: 'rgba(160,120,255,0.2)' },
      event: { fg: '#5EDDB2', bg: 'rgba(60,203,156,0.16)' },
      reminder: { fg: '#CACAD1', bg: 'rgba(118,118,128,0.24)' },
    });
  });

  it('일정·알림 색은 앱 기존 토큰(accentText·accentSoft·fg2·fill)과 같다', () => {
    expect(KIND_COLORS.light.event).toEqual({
      fg: APP_LIGHT.accentText,
      bg: APP_LIGHT.accentSoft,
    });
    expect(KIND_COLORS.dark.event).toEqual({
      fg: APP_DARK.accentText,
      bg: APP_DARK.accentSoft,
    });
    expect(KIND_COLORS.light.reminder).toEqual({
      fg: APP_LIGHT.fg2,
      bg: APP_LIGHT.fill,
    });
    expect(KIND_COLORS.dark.reminder).toEqual({
      fg: APP_DARK.fg2,
      bg: APP_DARK.fill,
    });
  });
});

describe('SCHEDULE_COLORS(상태·선택 칩 색 고정)', () => {
  it('급함 주황(ddFg), 지난 마감 빨강(overdue), 초록 글자(accentText), 선택 칩(fg/bg)', () => {
    expect(SCHEDULE_COLORS.light).toEqual({
      ddFg: '#B0300C',
      overdue: '#C62828',
      accentText: '#0B6A51',
      chipSelectedBg: '#111114',
      chipSelectedFg: '#FFFFFF',
    });
    expect(SCHEDULE_COLORS.dark).toEqual({
      ddFg: '#FF8A6E',
      overdue: '#E5484D',
      accentText: '#5EDDB2',
      chipSelectedBg: '#F5F5F7',
      chipSelectedFg: '#000000',
    });
    expect(SCHEDULE_COLORS.light.ddFg).toBe(APP_LIGHT.ddFg);
    expect(SCHEDULE_COLORS.dark.ddFg).toBe(APP_DARK.ddFg);
    expect(SCHEDULE_COLORS.light.accentText).toBe(APP_LIGHT.accentText);
    expect(SCHEDULE_COLORS.dark.accentText).toBe(APP_DARK.accentText);
    expect(SCHEDULE_COLORS.light.chipSelectedBg).toBe(APP_LIGHT.fg);
    expect(SCHEDULE_COLORS.light.chipSelectedFg).toBe(APP_LIGHT.bg);
    expect(SCHEDULE_COLORS.dark.chipSelectedBg).toBe(APP_DARK.fg);
    expect(SCHEDULE_COLORS.dark.chipSelectedFg).toBe(APP_DARK.bg);
  });
});

describe('KIND_ICON·icons.tsx PATHS', () => {
  it('종류별 아이콘 이름: 문서(file-text)·말풍선 둘(messages)·달력(calendar)·종(bell)', () => {
    expect(KIND_ICON).toEqual({
      assignment: 'file-text',
      discussion: 'messages',
      event: 'calendar',
      reminder: 'bell',
    });
  });

  it('종류 아이콘 4개와 체크 아이콘 모두 icons.tsx PATHS에 경로가 있다(24 격자)', () => {
    const src = read('../../components/icons.tsx');
    expect(src).toContain('viewBox="0 0 24 24"');
    const block = /const PATHS = \{([\s\S]*?)\} as const;/.exec(src)?.[1] ?? '';
    expect(block.length).toBeGreaterThan(0);
    for (const name of [...Object.values(KIND_ICON), 'check'] as const) {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const m = new RegExp(`(?:^|\\n)\\s*(?:'${escaped}'|${escaped}):\\s*\\[([\\s\\S]*?)\\],`).exec(
        block,
      );
      expect(m, `PATHS.${name}`).not.toBeNull();
      const paths = [...(m?.[1] ?? '').matchAll(/'([^']+)'/g)].map((x) => x[1]!);
      expect(paths.length, `PATHS.${name} 경로 개수`).toBeGreaterThan(0);
      for (const d of paths) expect(d.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('TILE·ROW_TOKENS(D-520 치수 고정)', () => {
  it('TILE 값이 시안과 글자 그대로 같다', () => {
    expect(TILE).toEqual({
      size: 36,
      radius: 10,
      icon: 19,
      stroke: 2,
      badge: 18,
      badgeIcon: 12,
      badgeStroke: 3,
      badgeOffset: -4,
      ring: 2,
    });
  });

  it('ROW_TOKENS 값이 시안과 글자 그대로 같다', () => {
    expect(ROW_TOKENS).toEqual({
      minHeight: 66,
      padV: 11,
      padH: 20,
      gap: 12,
      titleSize: 17,
      titleWeight: '600',
      titleLeading: 22,
      subSize: 14,
      subLeading: 19,
      rightMinW: 66,
      rightGap: 2,
      l1Size: 15,
      l1Leading: 20,
      l2Size: 14,
      l2Leading: 18,
      sepLeft: 68,
    });
    expect(ROW_TOKENS.sepLeft).toBe(ROW_TOKENS.padH + TILE.size + ROW_TOKENS.gap);
  });
});

describe('KindTile 구현 규약', () => {
  it('useTheme의 scheme·colors와 토큰을 쓰고 화면 낭독에서 칸을 숨기며 done 체크 배지를 그린다', () => {
    const src = read('./KindTile.tsx');
    expect(src).toContain('useTheme()');
    expect(src).toContain('KIND_COLORS[scheme][kind]');
    expect(src).toContain('KIND_ICON[kind]');
    expect(src).toContain('accessibilityElementsHidden');
    expect(src).toContain('TILE.size');
    expect(src).toContain('TILE.radius');
    expect(src).toContain('TILE.icon');
    expect(src).toContain('TILE.stroke');
    expect(src).toContain('TILE.badge');
    expect(src).toContain('TILE.badgeIcon');
    expect(src).toContain('TILE.badgeStroke');
    expect(src).toContain('TILE.badgeOffset');
    expect(src).toContain('TILE.ring');
    expect(src).toContain('colors.accent');
    expect(src).toContain('colors.accentFg');
    expect(src).toContain('colors.bg');
    expect(src).toContain('name="check"');
  });
});

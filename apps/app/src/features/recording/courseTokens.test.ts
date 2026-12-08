import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { APP_DARK, APP_LIGHT } from '../../theme/appColors';
import { courseLook } from './courseIcon';
import {
  COURSE_COLORS,
  NONE_TILE,
  STAGE_COURSE_COLORS,
  TILE_ICON_SIZES,
  TILE_RADII,
  TILE_SIZES,
  TILE_STROKE,
  tileSpec,
} from './courseTokens';

const read = (f: string) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');

describe('COURSE_COLORS·STAGE_COURSE_COLORS(D-552 과목 색 고정)', () => {
  it('밝게(light) 과목 색 표가 시안 B+ 값과 글자 그대로 같다', () => {
    expect(COURSE_COLORS.light).toEqual({
      k1: { fg: '#0B7285', bg: '#E1F2F4' },
      k2: { fg: '#8C5A00', bg: '#FBEFD9' },
      k3: { fg: '#5B6713', bg: '#EEF2D8' },
      k4: { fg: '#8A4A26', bg: '#F6EAE2' },
      k5: { fg: '#4D5B70', bg: '#E8ECF1' },
      k0: { fg: '#4E4E55', bg: 'rgba(118,118,128,0.12)' },
    });
  });

  it('어둡게(dark) 과목 색 표가 시안 B+ 값과 글자 그대로 같다', () => {
    expect(COURSE_COLORS.dark).toEqual({
      k1: { fg: '#66C9D6', bg: 'rgba(80,200,215,0.17)' },
      k2: { fg: '#F0B85A', bg: 'rgba(240,180,80,0.17)' },
      k3: { fg: '#C5D16E', bg: 'rgba(190,205,100,0.17)' },
      k4: { fg: '#E8A47E', bg: 'rgba(230,150,110,0.17)' },
      k5: { fg: '#AFBCD0', bg: 'rgba(170,185,210,0.17)' },
      k0: { fg: '#CACAD1', bg: 'rgba(118,118,128,0.28)' },
    });
  });

  it('STAGE_COURSE_COLORS는 어둡게 표와 같은 값이다', () => {
    expect(STAGE_COURSE_COLORS).toEqual(COURSE_COLORS.dark);
  });

  it('앱 기존 토큰(fg2·fill·fg3)과 같은 색은 appColors 값과 일치한다', () => {
    expect(COURSE_COLORS.light.k0).toEqual({
      fg: APP_LIGHT.fg2,
      bg: APP_LIGHT.fill,
    });
    expect(COURSE_COLORS.dark.k0.fg).toBe(APP_DARK.fg2);
    expect(NONE_TILE.light).toEqual({
      border: APP_LIGHT.fg3,
      fg: APP_LIGHT.fg3,
    });
    expect(NONE_TILE.dark).toEqual({
      border: APP_DARK.fg3,
      fg: APP_DARK.fg3,
    });
    expect(NONE_TILE.stage.fg).toBe(APP_DARK.fg3);
  });
});

describe('NONE_TILE·TILE_SIZES·아이콘·모서리 상수 고정', () => {
  it('NONE_TILE 값이 시안 B+와 글자 그대로 같다', () => {
    expect(NONE_TILE).toEqual({
      bg: 'transparent',
      borderWidth: 1.5,
      iconDelta: -1,
      stroke: 2.4,
      light: { border: '#67676E', fg: '#67676E' },
      dark: { border: '#A2A2AA', fg: '#A2A2AA' },
      stage: { border: '#8E8E96', fg: '#A2A2AA' },
    });
  });

  it('TILE_SIZES·TILE_ICON_SIZES·TILE_RADII·TILE_STROKE 값이 시안 B+와 같다', () => {
    expect(TILE_SIZES).toEqual({ chip: 30, row: 36, hero: 40 });
    expect(TILE_ICON_SIZES).toEqual({ 30: 17, 36: 19, 40: 21 });
    expect(TILE_RADII).toEqual({ 30: 8.4, 36: 10, 40: 11.2 });
    expect(TILE_STROKE).toBe(2);
  });
});

describe('tileSpec(칸 크기별 모서리·아이콘 크기·색 순수 계산)', () => {
  it('과목 칸은 크기별 모서리(8.4/10/11.2)·아이콘(17/19/21)·선 굵기 2를 돌려준다', () => {
    const look = courseLook('전자기학'); // magnet, k1
    expect(tileSpec(30, look, 'light', false)).toEqual({
      size: 30,
      radius: 8.4,
      icon: 17,
      stroke: 2,
      glyph: 'magnet',
      fg: '#0B7285',
      bg: '#E1F2F4',
      borderColor: null,
      borderWidth: 0,
      dashed: false,
    });
    expect(tileSpec(36, look, 'light', false)).toEqual({
      size: 36,
      radius: 10,
      icon: 19,
      stroke: 2,
      glyph: 'magnet',
      fg: '#0B7285',
      bg: '#E1F2F4',
      borderColor: null,
      borderWidth: 0,
      dashed: false,
    });
    expect(tileSpec(40, look, 'dark', false)).toEqual({
      size: 40,
      radius: 11.2,
      icon: 21,
      stroke: 2,
      glyph: 'magnet',
      fg: '#66C9D6',
      bg: 'rgba(80,200,215,0.17)',
      borderColor: null,
      borderWidth: 0,
      dashed: false,
    });
  });

  it('검은 무대(onStage=true)에서는 밝은 화면에서도 어둡게 표 색을 쓴다', () => {
    const look = courseLook('회로이론'); // zap, k2
    expect(tileSpec(30, look, 'light', true)).toEqual({
      size: 30,
      radius: 8.4,
      icon: 17,
      stroke: 2,
      glyph: 'zap',
      fg: '#F0B85A',
      bg: 'rgba(240,180,80,0.17)',
      borderColor: null,
      borderWidth: 0,
      dashed: false,
    });
    expect(tileSpec(40, courseLook('기타'), 'light', true)).toEqual({
      size: 40,
      radius: 11.2,
      icon: 21,
      stroke: 2,
      glyph: 'book',
      fg: '#CACAD1',
      bg: 'rgba(118,118,128,0.28)',
      borderColor: null,
      borderWidth: 0,
      dashed: false,
    });
  });

  it('과목 없음 칸은 투명 바탕·점선 테두리 1.5·qmark(칸 아이콘 크기 - 1, 선 2.4)를 돌려준다', () => {
    const none = courseLook(null);
    expect(tileSpec(30, none, 'light', false)).toEqual({
      size: 30,
      radius: 8.4,
      icon: 16,
      stroke: 2.4,
      glyph: 'qmark',
      fg: '#67676E',
      bg: 'transparent',
      borderColor: '#67676E',
      borderWidth: 1.5,
      dashed: true,
    });
    expect(tileSpec(36, none, 'dark', false)).toEqual({
      size: 36,
      radius: 10,
      icon: 18,
      stroke: 2.4,
      glyph: 'qmark',
      fg: '#A2A2AA',
      bg: 'transparent',
      borderColor: '#A2A2AA',
      borderWidth: 1.5,
      dashed: true,
    });
    expect(tileSpec(40, none, 'light', true)).toEqual({
      size: 40,
      radius: 11.2,
      icon: 20,
      stroke: 2.4,
      glyph: 'qmark',
      fg: '#A2A2AA',
      bg: 'transparent',
      borderColor: '#8E8E96',
      borderWidth: 1.5,
      dashed: true,
    });
    expect(tileSpec(30, none, 'dark', true)).toEqual({
      size: 30,
      radius: 8.4,
      icon: 16,
      stroke: 2.4,
      glyph: 'qmark',
      fg: '#A2A2AA',
      bg: 'transparent',
      borderColor: '#8E8E96',
      borderWidth: 1.5,
      dashed: true,
    });
  });
});

describe('CourseTile 구현 규약', () => {
  it('courseLook·tileSpec·COURSE_PATHS·react-native-svg를 쓰고 화면 낭독에서 숨긴다', () => {
    const src = read('./CourseTile.tsx');
    expect(src).toContain("from 'react-native-svg'");
    expect(src).toContain('courseLook(course)');
    expect(src).toContain('tileSpec(size, courseLook(course), scheme, onStage)');
    expect(src).toContain('COURSE_PATHS[spec.glyph]');
    expect(src).toContain('accessibilityElementsHidden');
    expect(src).toContain('importantForAccessibility="no-hide-descendants"');
    expect(src).toContain("borderStyle: spec.dashed ? 'dashed' : 'solid'");
    expect(src).not.toContain('components/icons');
  });
});

import { describe, expect, it } from 'vitest';
import { APP_DARK, APP_LIGHT } from '../../theme/appColors';
import { TILE_SIZES } from './courseTokens';
import { DOCK, EMPTY, HERO, PILL, ROW, SAVED, STAGE, TITLE } from './recordingTokens';

describe('recordingTokens(D-552 시안 B+ 상수 글자 그대로 비교)', () => {
  it('TITLE 값이 시안 B+와 글자 그대로 같다', () => {
    expect(TITLE).toEqual({
      size: 32,
      leading: 38,
      weight: '700',
      tracking: -0.02,
    });
  });

  it('DOCK 값이 시안 B+와 글자 그대로 같다', () => {
    expect(DOCK).toEqual({
      main: 84,
      core: 62,
      stopCore: 30,
      stopRadius: 9,
      side: 58,
      sideLift: 13,
      labelGap: 8,
      label: { size: 14, weight: '500', leading: 18 },
      slotWidth: 112,
      morphMs: 260,
      morphBezier: [0.2, 0.8, 0.2, 1],
      pressScale: 0.95,
      coreGradient: {
        light: ['#D9382C', '#B0201A'],
        dark: ['#FF5E52', '#DE3328'],
      },
      coreShadow: {
        offsetY: 6,
        radius: 14,
      },
    });
  });

  it('STAGE 값이 시안 B+와 글자 그대로 같다', () => {
    expect(STAGE).toEqual({
      inset: 12,
      radius: 38,
      ink: { light: '#141417', dark: '#1C1C1E' },
      pad: { top: 58, x: 20, bottom: 22 },
      topRow: { top: 18, left: 16, right: 22 },
      glow: { color: 'rgba(255,69,58,0.34)', w: 560, h: 420, topPct: -34, breathMs: 2800 },
      timer: {
        size: 84,
        leading: 92,
        weight: '200',
        color: '#FFFFFF',
        pausedColor: 'rgba(255,255,255,0.45)',
      },
      sub: { size: 14, leading: 20, color: '#A2A2AA', marginTop: 2 },
      reason: { size: 15, leading: 21, color: '#CACAD1', marginTop: 6 },
      live: {
        size: 15,
        weight: '700',
        color: '#FF8A80',
        pausedColor: '#CACAD1',
        dot: 9,
        dotPausedColor: '#A2A2AA',
        gap: 7,
      },
      shadow: {
        light: { offsetY: 22, radius: 44, color: '#000000', opacity: 0.42 },
        darkBorder: { width: 1, color: 'rgba(255,255,255,0.09)' },
      },
      wave: {
        h: 84,
        step: 5.5,
        bar: 3,
        barRadius: 1.5,
        minBar: 3,
        top: 16,
        ampPad: 4,
        playheadAt: 0.7,
        dotRadius: 1.4,
        past: '#FF8A80',
        pausedPast: 'rgba(255,255,255,0.38)',
        future: 'rgba(255,255,255,0.3)',
        playhead: {
          stroke: 2,
          color: '#FF8A80',
          paused: 'rgba(255,255,255,0.5)',
          headRadius: 4,
        },
        pin: {
          line: 'rgba(255,255,255,0.3)',
          flag: '#FF8A80',
          w: 8,
          h: 6.4,
        },
        marginTop: 18,
      },
      track: {
        marginTop: 20,
        h: 4,
        radius: 2,
        bg: 'rgba(255,255,255,0.16)',
        fill: 'rgba(255,255,255,0.34)',
        dot: 12,
        dotRing: 2,
        dotTop: -4,
        dotColor: '#FF8A80',
        label: {
          size: 14,
          leading: 18,
          color: '#A2A2AA',
          nowColor: '#F5F5F7',
          marginTop: 9,
        },
      },
      chips: {
        marginTop: 18,
        gap: 8,
        h: 32,
        padX: 11,
        bg: 'rgba(255,255,255,0.1)',
        size: 14,
        color: '#F5F5F7',
        flag: 14,
        flagColor: '#FF8A80',
        max: 4,
      },
      hint: { size: 15, leading: 21, color: '#CACAD1', marginTop: 16 },
      courseChip: {
        h: 38,
        padL: 4,
        padR: 10,
        gap: 8,
        bg: 'rgba(255,255,255,0.09)',
        size: 15,
        weight: '600',
        color: '#F5F5F7',
        noneColor: '#CACAD1',
        nameMax: 168,
        chev: 16,
        chevStroke: 2.2,
        chevColor: '#A2A2AA',
        hitSlop: 3,
      },
    });
  });

  it('HERO 값이 시안 B+와 글자 그대로 같다', () => {
    expect(HERO).toEqual({
      marginTop: 14,
      marginX: 12,
      marginBottom: 4,
      radius: 28,
      ink: { light: '#141417', dark: '#1C1C1E' },
      pad: { y: 18, x: 20 },
      tile: 40,
      gap: 12,
      title: { size: 19, leading: 25, weight: '700', color: '#FFFFFF' },
      sub: { size: 15, leading: 20, color: '#CACAD1', marginTop: 1 },
      chev: { size: 18, color: '#A2A2AA' },
      wave: {
        h: 34,
        top: 10,
        step: 4,
        bar: 2.4,
        fill: 'rgba(255,255,255,0.42)',
        marginTop: 14,
        pin: '#FF8A80',
        pinLineOpacity: 0.6,
      },
      status: {
        marginTop: 12,
        size: 14,
        leading: 19,
        weight: '600',
        color: '#5EDDB2',
        errColor: '#FF8A80',
        barH: 5,
        barBg: 'rgba(255,255,255,0.14)',
        barFill: '#5EDDB2',
        gap: 10,
      },
    });
    expect(HERO.ink).toBe(STAGE.ink);
    expect(HERO.tile).toBe(TILE_SIZES.hero);
  });

  it('ROW 값이 시안 B+와 글자 그대로 같다', () => {
    expect(ROW).toEqual({
      padY: 14,
      padX: 20,
      gap: 12,
      tile: 36,
      title: { size: 17, leading: 22, weight: '600' },
      sub: { size: 15, leading: 20, marginTop: 2, colorToken: 'fg2' },
      status: {
        marginTop: 6,
        size: 14,
        leading: 19,
        gap: 6,
        progressToken: 'fg2',
        doneToken: 'accentText',
        doneWeight: '600',
        errorToken: 'destructive',
        errorWeight: '600',
      },
      bar: { h: 4, maxW: 120, radius: 2, marginLeft: 4 },
      retry: {
        h: 36,
        padX: 14,
        size: 15,
        weight: '600',
        marginTop: 10,
        hit: 4,
        bgToken: 'fill',
      },
      chev: { size: 18, colorToken: 'fg3' },
      sepLeft: 68,
      listTop: 6,
    });
    expect(ROW.sepLeft).toBe(ROW.padX + ROW.tile + ROW.gap);
    expect(ROW.tile).toBe(TILE_SIZES.row);
  });

  it('EMPTY 값이 시안 B+와 글자 그대로 같다', () => {
    expect(EMPTY).toEqual({
      padX: 28,
      title: { size: 25, leading: 32, weight: '700' },
      lead: { size: 16, leading: 23, marginTop: 6, colorToken: 'fg2' },
      listTop: 22,
      listGap: 16,
      itemGap: 14,
      box: {
        size: 40,
        radius: 12,
        icon: 20,
        iconColor: '#FF8A80',
        ink: { light: '#141417', dark: '#1C1C1E' },
      },
      itemTitle: { size: 17, leading: 22, weight: '600' },
      itemSub: { size: 15, leading: 21, marginTop: 1, colorToken: 'fg2' },
      mine: {
        marginTop: 26,
        text: { size: 15, leading: 21 },
        cols: 5,
        gap: 4,
        rowTop: 10,
        tile: 36,
        labelSize: 14,
        labelLeading: 18,
        labelGap: 6,
      },
    });
    expect(EMPTY.box.ink).toBe(STAGE.ink);
    expect(EMPTY.mine.tile).toBe(TILE_SIZES.row);
  });

  it('SAVED 값이 시안 B+와 글자 그대로 같다', () => {
    expect(SAVED).toEqual({
      marginTop: 18,
      radius: 28,
      pad: { y: 18, x: 20 },
      tile: 40,
      name: { size: 17, leading: 22, weight: '700', color: '#FFFFFF' },
      time: { size: 14, leading: 20, color: '#CACAD1' },
      big: { size: 48, leading: 56, weight: '200', marginTop: 2 },
      wave: {
        h: 40,
        top: 10,
        step: 4,
        bar: 2.4,
        fill: 'rgba(255,255,255,0.45)',
        marginTop: 10,
      },
      up: {
        marginTop: 12,
        size: 15,
        leading: 20,
        color: '#CACAD1',
        gap: 10,
        barH: 6,
        barRadius: 3,
        barBg: 'rgba(255,255,255,0.16)',
        barFill: '#5EDDB2',
      },
    });
    expect(SAVED.tile).toBe(TILE_SIZES.hero);
  });

  it('PILL 값이 시안 B+와 글자 그대로 같다', () => {
    expect(PILL).toEqual({
      h: 44,
      padL: 7,
      padR: 16,
      gap: 8,
      tile: 30,
      size: 16,
      weight: '600',
      selectedBg: 'fg',
      selectedFg: 'bg',
    });
    expect(PILL.tile).toBe(TILE_SIZES.chip);
  });
});

describe('APP_DARK 토큰 일치 검증', () => {
  it('#CACAD1은 APP_DARK.fg2와 같다', () => {
    expect(APP_DARK.fg2).toBe('#CACAD1');
    for (const c of [
      STAGE.reason.color,
      STAGE.live.pausedColor,
      STAGE.hint.color,
      STAGE.courseChip.noneColor,
      HERO.sub.color,
      SAVED.time.color,
      SAVED.up.color,
    ]) {
      expect(c).toBe(APP_DARK.fg2);
    }
  });

  it('#A2A2AA는 APP_DARK.fg3와 같다', () => {
    expect(APP_DARK.fg3).toBe('#A2A2AA');
    for (const c of [
      STAGE.sub.color,
      STAGE.live.dotPausedColor,
      STAGE.track.label.color,
      STAGE.courseChip.chevColor,
      HERO.chev.color,
    ]) {
      expect(c).toBe(APP_DARK.fg3);
    }
  });

  it('#5EDDB2는 APP_DARK.accentText와 같다', () => {
    expect(APP_DARK.accentText).toBe('#5EDDB2');
    for (const c of [HERO.status.color, HERO.status.barFill, SAVED.up.barFill]) {
      expect(c).toBe(APP_DARK.accentText);
    }
  });

  it('#FF8A80은 APP_DARK.recFg와 같다', () => {
    expect(APP_DARK.recFg).toBe('#FF8A80');
    for (const c of [
      STAGE.live.color,
      STAGE.wave.past,
      STAGE.wave.playhead.color,
      STAGE.wave.pin.flag,
      STAGE.track.dotColor,
      STAGE.chips.flagColor,
      HERO.wave.pin,
      HERO.status.errColor,
      EMPTY.box.iconColor,
    ]) {
      expect(c).toBe(APP_DARK.recFg);
    }
  });

  it('#F5F5F7은 APP_DARK.fg, #1C1C1E는 APP_DARK.surface와 같다', () => {
    expect(APP_DARK.fg).toBe('#F5F5F7');
    expect(STAGE.track.label.nowColor).toBe(APP_DARK.fg);
    expect(STAGE.chips.color).toBe(APP_DARK.fg);
    expect(STAGE.courseChip.color).toBe(APP_DARK.fg);
    expect(STAGE.ink.dark).toBe(APP_DARK.surface);
  });

  it('색 토큰 이름 참조는 APP_LIGHT·APP_DARK에 모두 존재하는 키다', () => {
    const tokenRefs = [
      ROW.sub.colorToken,
      ROW.status.progressToken,
      ROW.status.doneToken,
      ROW.status.errorToken,
      ROW.retry.bgToken,
      ROW.chev.colorToken,
      EMPTY.lead.colorToken,
      EMPTY.itemSub.colorToken,
      PILL.selectedBg,
      PILL.selectedFg,
    ];
    for (const key of tokenRefs) {
      expect(typeof APP_LIGHT[key]).toBe('string');
      expect(typeof APP_DARK[key]).toBe('string');
    }
  });
});

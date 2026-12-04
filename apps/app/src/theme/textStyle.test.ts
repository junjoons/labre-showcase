import { describe, expect, it } from 'vitest';
import { inputTextProps, textStyle, TYPE_SCALE, type TextVariant } from './textStyle';

const variants = Object.keys(TYPE_SCALE) as TextVariant[];

describe('글자 크기 기준(DESIGN.md v3)', () => {
  it('v3 위계 표 값 그대로다', () => {
    const table = Object.fromEntries(
      variants.map((v) => [v, [TYPE_SCALE[v].size, TYPE_SCALE[v].weight]]),
    );
    expect(table).toEqual({
      largeTitle: [34, '700'],
      title1: [27, '700'],
      dateline: [25, '700'],
      title2: [21, '700'],
      body: [19, '400'],
      bodyStrong: [19, '600'],
      chatBody: [17, '400'],
      chatBodyStrong: [17, '600'],
      headline: [18, '600'],
      statusLine: [17, '400'],
      subhead: [16, '400'],
      sectionLabel: [15, '600'],
      meta: [15, '400'],
      footnote: [14, '400'],
      caption: [14, '500'],
      tag: [14, '600'],
      tabLabel: [12, '600'],
      timer: [64, '300'],
    });
  });

  it('행간은 시안 값이다(큰 제목 41, 제목 34, 카드 제목 28, 본문 27, 목록 제목 24, 상태 안내 24, 보조 23, 메타 20, 캡션 20, 탭 라벨 15, 날짜 큰 줄 32)', () => {
    const lh = (v: TextVariant) => textStyle(v).lineHeight;
    expect(lh('largeTitle')).toBe(41);
    expect(lh('title1')).toBe(34);
    expect(lh('title2')).toBe(28);
    expect(lh('body')).toBe(27);
    expect(lh('chatBody')).toBe(24);
    expect(lh('chatBodyStrong')).toBe(24);
    expect(lh('headline')).toBe(24);
    expect(lh('statusLine')).toBe(24);
    expect(lh('subhead')).toBe(23);
    expect(lh('meta')).toBe(20);
    expect(lh('caption')).toBe(20);
    expect(lh('tabLabel')).toBe(15);
    expect(lh('dateline')).toBe(32);
  });

  it('탭 라벨 12 말고는 14pt 미만이 없고 본문은 19pt다', () => {
    for (const v of variants)
      expect(TYPE_SCALE[v].size).toBeGreaterThanOrEqual(v === 'tabLabel' ? 12 : 14);
    expect(textStyle('body').fontSize).toBe(19);
  });

  it('배율 상한은 1.0~1.6이고 타이머는 고정, 본문은 1.6이다', () => {
    for (const v of variants) {
      expect(TYPE_SCALE[v].maxScale).toBeGreaterThanOrEqual(1);
      expect(TYPE_SCALE[v].maxScale).toBeLessThanOrEqual(1.6);
    }
    expect(TYPE_SCALE.timer.maxScale).toBe(1);
    expect(TYPE_SCALE.body.maxScale).toBe(1.6);
  });

  it('음수 자간은 숫자 없는 큰 제목(큰 제목·제목)에만 있고 나머지는 0이거나 -0.01~-0.012em이다', () => {
    for (const v of variants) {
      const em = textStyle(v).letterSpacing / TYPE_SCALE[v].size;
      if (v === 'largeTitle' || v === 'title1') {
        expect(em).toBeLessThanOrEqual(-0.02);
        expect(em).toBeGreaterThanOrEqual(-0.03 - 1e-9);
      } else if (v === 'dateline' || v === 'timer' || v === 'tabLabel') {
        expect(em).toBe(0);
      } else {
        expect(em).toBeLessThanOrEqual(-0.01 + 1e-9);
        expect(em).toBeGreaterThanOrEqual(-0.012 - 1e-9);
      }
    }
  });

  it('날짜 큰 줄(dateline)은 자간 0이고 고정폭 숫자가 없다(11/10 [주인 지시 원문 가림])', () => {
    const s = textStyle('dateline');
    expect(s.letterSpacing).toBe(0);
    expect(s).not.toHaveProperty('fontVariant');
    expect(TYPE_SCALE.dateline).not.toHaveProperty('tabular');
  });

  it('plain을 켜면 어느 변형이든 자간 0이고 고정폭 숫자가 빠진다(문장에 섞인 날짜·시각)', () => {
    for (const v of variants) {
      const s = textStyle(v, undefined, true);
      expect(s.letterSpacing).toBe(0);
      expect(s).not.toHaveProperty('fontVariant');
    }
    expect(textStyle('body', true, true)).not.toHaveProperty('fontVariant');
  });

  it('tabular-nums는 타이머 또는 요청한 칸에만 붙는다', () => {
    expect(textStyle('body').fontVariant).toBeUndefined();
    expect(textStyle('footnote', true).fontVariant).toEqual(['tabular-nums']);
    expect(textStyle('timer').fontVariant).toEqual(['tabular-nums']);
    for (const v of variants) if (v !== 'timer') expect(textStyle(v).fontVariant).toBeUndefined();
  });

  it('글꼴을 지정하지 않는다(시스템 글꼴)', () => {
    expect(textStyle('body')).not.toHaveProperty('fontFamily');
  });

  it('TextInput도 글자 키움을 켜고 변형의 배율 상한을 쓴다', () => {
    const p = inputTextProps('body');
    expect(p.allowFontScaling).toBe(true);
    expect(p.maxFontSizeMultiplier).toBe(1.6);
    expect(p.style.fontSize).toBe(19);
    expect(p.style).not.toHaveProperty('lineHeight');
  });

  it('대화 글자 단계 chatBody(17/400)·chatBodyStrong(17/600)과 입력창 속성을 제공한다', () => {
    expect(TYPE_SCALE.chatBody).toEqual({
      size: 17,
      weight: '400',
      maxScale: 1.6,
      tracking: -0.01,
      leading: 24 / 17,
    });
    expect(TYPE_SCALE.chatBodyStrong).toEqual({
      size: 17,
      weight: '600',
      maxScale: 1.6,
      tracking: -0.01,
      leading: 24 / 17,
    });
    expect(textStyle('chatBody')).toEqual({
      fontSize: 17,
      fontWeight: '400',
      lineHeight: 24,
      letterSpacing: 17 * -0.01,
    });
    expect(textStyle('chatBodyStrong')).toEqual({
      fontSize: 17,
      fontWeight: '600',
      lineHeight: 24,
      letterSpacing: 17 * -0.01,
    });
    const input = inputTextProps('chatBody');
    expect(input.allowFontScaling).toBe(true);
    expect(input.maxFontSizeMultiplier).toBe(1.6);
    expect(input.style.fontSize).toBe(17);
    expect(input.style.fontWeight).toBe('400');
    expect(input.style).not.toHaveProperty('lineHeight');
  });
});

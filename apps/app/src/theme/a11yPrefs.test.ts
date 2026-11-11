import { describe, expect, it } from 'vitest';
import {
  A11Y_OFF,
  mergeQaA11y,
  parseQaA11y,
  subscribeA11yPrefs,
  type A11yInfoLike,
  type A11yPrefs,
} from './a11yPrefs';

function fakeInfo(initial: { rt?: boolean; dsc?: boolean; rm?: boolean } = {}) {
  const handlers = new Map<string, Set<(v: boolean) => void>>();
  const info: A11yInfoLike = {
    isReduceTransparencyEnabled: async () => !!initial.rt,
    isDarkerSystemColorsEnabled: async () => !!initial.dsc,
    isReduceMotionEnabled: async () => !!initial.rm,
    addEventListener(name, h) {
      const set = handlers.get(name) ?? new Set();
      set.add(h);
      handlers.set(name, set);
      return { remove: () => void set.delete(h) };
    },
  };
  const emit = (name: string, v: boolean) => handlers.get(name)?.forEach((h) => h(v));
  const count = (name: string) => handlers.get(name)?.size ?? 0;
  return { info, emit, count };
}

const tick = () => new Promise((r) => setTimeout(r, 0));

function collect(info: A11yInfoLike) {
  let prefs: A11yPrefs = { ...A11Y_OFF };
  const stop = subscribeA11yPrefs(info, (p) => (prefs = { ...prefs, ...p }));
  return { get: () => prefs, stop };
}

describe('subscribeA11yPrefs', () => {
  it('처음 값을 읽어 온다', async () => {
    const f = fakeInfo({ rt: true, dsc: false, rm: true });
    const c = collect(f.info);
    await tick();
    expect(c.get()).toEqual({
      reduceTransparency: true,
      increaseContrast: false,
      reduceMotion: true,
    });
  });

  it('세 이벤트를 따로 구독하고 바뀐 값만 반영한다', async () => {
    const f = fakeInfo();
    const c = collect(f.info);
    await tick();
    f.emit('reduceTransparencyChanged', true);
    expect(c.get()).toEqual({ ...A11Y_OFF, reduceTransparency: true });
    f.emit('darkerSystemColorsChanged', true);
    f.emit('reduceMotionChanged', true);
    expect(c.get()).toEqual({
      reduceTransparency: true,
      increaseContrast: true,
      reduceMotion: true,
    });
    f.emit('reduceTransparencyChanged', false);
    expect(c.get().reduceTransparency).toBe(false);
  });

  it('해제하면 구독이 모두 빠지고 늦게 온 첫 값은 버린다', async () => {
    const f = fakeInfo({ rm: true });
    const c = collect(f.info);
    c.stop();
    await tick();
    expect(c.get()).toEqual(A11Y_OFF);
    for (const n of [
      'reduceTransparencyChanged',
      'darkerSystemColorsChanged',
      'reduceMotionChanged',
    ])
      expect(f.count(n)).toBe(0);
  });

  it('첫 값 읽기가 실패해도 꺼진 값으로 둔다', async () => {
    const f = fakeInfo();
    f.info.isReduceMotionEnabled = async () => {
      throw new Error('x');
    };
    const c = collect(f.info);
    await tick();
    expect(c.get()).toEqual(A11Y_OFF);
  });
});

describe('QA 강제값', () => {
  it('쉼표 목록을 읽는다', () => {
    expect(parseQaA11y('reduceTransparency,increaseContrast,reduceMotion')).toEqual({
      reduceTransparency: true,
      increaseContrast: true,
      reduceMotion: true,
    });
    expect(parseQaA11y('reduceMotion')).toEqual({ reduceMotion: true });
  });
  it('모르는 이름·빈 값·문자열이 아닌 값은 무시한다', () => {
    expect(parseQaA11y('foo, reduceMotion ,')).toEqual({ reduceMotion: true });
    expect(parseQaA11y('')).toEqual({});
    expect(parseQaA11y(undefined)).toEqual({});
    expect(parseQaA11y(3)).toEqual({});
  });
  it('강제값은 켜기만 한다(시스템이 켠 값은 끄지 않는다)', () => {
    const sys: A11yPrefs = {
      reduceTransparency: false,
      increaseContrast: true,
      reduceMotion: false,
    };
    expect(mergeQaA11y(sys, { reduceTransparency: true })).toEqual({
      reduceTransparency: true,
      increaseContrast: true,
      reduceMotion: false,
    });
    expect(mergeQaA11y(sys, {})).toEqual(sys);
    expect(mergeQaA11y(sys, null)).toEqual(sys);
  });
});

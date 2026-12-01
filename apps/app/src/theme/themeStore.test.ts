import { describe, expect, it } from 'vitest';
import type { KeyValueStore } from '../features/onboarding/onboardingStore';
import { readThemeMode, writeThemeMode } from './themeStore';

/** react-native Settings(NSUserDefaults)처럼 앱을 다시 켜도 남는 저장소 흉내 */
function memoryStore(): KeyValueStore & { raw: Record<string, unknown> } {
  const raw: Record<string, unknown> = {};
  return { raw, get: (k) => raw[k], set: (v) => Object.assign(raw, v) };
}

describe('화면 테마 저장(D-250)', () => {
  it('저장한 적이 없으면 자동', () => {
    expect(readThemeMode(memoryStore())).toBe('auto');
  });
  it('고른 테마는 앱을 다시 켠 뒤에도 그대로', () => {
    const disk = memoryStore();
    writeThemeMode(disk, 'dark');
    // 다시 켬: 같은 저장소를 새로 읽는다
    expect(readThemeMode(disk)).toBe('dark');
    writeThemeMode(disk, 'light');
    expect(readThemeMode(disk)).toBe('light');
    writeThemeMode(disk, 'auto');
    expect(readThemeMode(disk)).toBe('auto');
  });
  it('모르는 값이나 깨진 값은 자동', () => {
    const disk = memoryStore();
    for (const bad of ['sepia', 1, null, '', { mode: 'dark' }]) {
      disk.raw['labre.themeMode'] = bad;
      expect(readThemeMode(disk)).toBe('auto');
    }
  });
  it('온보딩 완료 키와 섞이지 않는다', () => {
    const disk = memoryStore();
    writeThemeMode(disk, 'dark');
    expect(Object.keys(disk.raw)).toEqual(['labre.themeMode']);
  });
});

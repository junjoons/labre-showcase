import { describe, expect, it } from 'vitest';
import { readOnboardingDone, writeOnboardingDone, type KeyValueStore } from './onboardingStore';

// 재실행을 흉내 낸다. 값은 기기 저장소에 남고 앱은 처음부터 다시 읽는다.
function deviceStore(): KeyValueStore {
  const saved: Record<string, unknown> = {};
  return { get: (key) => saved[key], set: (values) => void Object.assign(saved, values) };
}

describe('onboardingStore', () => {
  it('저장한 적이 없으면 미완료다', () => {
    expect(readOnboardingDone(deviceStore())).toBe(false);
  });

  it('완료를 저장하면 다시 읽어도 유지된다', () => {
    const store = deviceStore();
    writeOnboardingDone(store, true);
    expect(readOnboardingDone(store)).toBe(true);
  });

  it('초기화하면 다시 미완료가 된다', () => {
    const store = deviceStore();
    writeOnboardingDone(store, true);
    writeOnboardingDone(store, false);
    expect(readOnboardingDone(store)).toBe(false);
  });
});

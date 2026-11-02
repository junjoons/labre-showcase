// 온보딩 완료를 기기에 남긴다. 앱에서는 react-native Settings(NSUserDefaults)를 넘긴다.
export interface KeyValueStore {
  get(key: string): unknown;
  set(values: Record<string, unknown>): void;
}

const KEY = 'labre.onboardingDone';

export const readOnboardingDone = (store: KeyValueStore) => store.get(KEY) === '1';

export const writeOnboardingDone = (store: KeyValueStore, done: boolean) =>
  store.set({ [KEY]: done ? '1' : '0' });

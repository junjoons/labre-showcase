// 손쉬운 사용 설정 세 가지(투명도 줄이기·명암 높이기·동작 줄이기)를 읽고 구독하는 순수 로직. 훅은 useA11yPrefs.
export type A11yPrefs = {
  reduceTransparency: boolean;
  increaseContrast: boolean;
  reduceMotion: boolean;
};

export const A11Y_OFF: A11yPrefs = {
  reduceTransparency: false,
  increaseContrast: false,
  reduceMotion: false,
};

type EventName = 'reduceTransparencyChanged' | 'darkerSystemColorsChanged' | 'reduceMotionChanged';

/** react-native AccessibilityInfo 중 쓰는 부분. */
export type A11yInfoLike = {
  isReduceTransparencyEnabled(): Promise<boolean>;
  isDarkerSystemColorsEnabled(): Promise<boolean>;
  isReduceMotionEnabled(): Promise<boolean>;
  addEventListener(name: EventName, handler: (value: boolean) => void): { remove(): void };
};

const SOURCES: [keyof A11yPrefs, EventName, keyof A11yInfoLike][] = [
  ['reduceTransparency', 'reduceTransparencyChanged', 'isReduceTransparencyEnabled'],
  ['increaseContrast', 'darkerSystemColorsChanged', 'isDarkerSystemColorsEnabled'],
  ['reduceMotion', 'reduceMotionChanged', 'isReduceMotionEnabled'],
];

/** 처음 값을 읽고 변경 이벤트를 구독한다. 바뀐 항목만 onChange로 알리고, 반환 함수로 해제한다. */
export function subscribeA11yPrefs(
  info: A11yInfoLike,
  onChange: (patch: Partial<A11yPrefs>) => void,
): () => void {
  let alive = true;
  const subs = SOURCES.map(([key, event, read]) => {
    (info[read] as () => Promise<boolean>)
      .call(info)
      .then((v) => alive && onChange({ [key]: !!v }))
      .catch(() => {});
    return info.addEventListener(event, (v) => alive && onChange({ [key]: !!v }));
  });
  return () => {
    alive = false;
    subs.forEach((s) => s.remove());
  };
}

/** QA 빌드 launch arg `-qaA11y reduceTransparency,increaseContrast,reduceMotion`. 시뮬레이터 설정으로 켤 수 없는 값을 강제한다. */
export function parseQaA11y(raw: unknown): Partial<A11yPrefs> {
  if (typeof raw !== 'string') return {};
  const out: Partial<A11yPrefs> = {};
  for (const name of raw.split(',').map((s) => s.trim())) {
    if (name === 'reduceTransparency' || name === 'increaseContrast' || name === 'reduceMotion')
      out[name] = true;
  }
  return out;
}

/** 강제값은 켜기만 한다. 시스템이 켠 값은 끄지 않는다. */
export function mergeQaA11y(
  prefs: A11yPrefs,
  forced: Partial<A11yPrefs> | null | undefined,
): A11yPrefs {
  if (!forced) return prefs;
  return {
    reduceTransparency: prefs.reduceTransparency || !!forced.reduceTransparency,
    increaseContrast: prefs.increaseContrast || !!forced.increaseContrast,
    reduceMotion: prefs.reduceMotion || !!forced.reduceMotion,
  };
}

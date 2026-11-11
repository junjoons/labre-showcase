import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Settings } from 'react-native';
import {
  A11Y_OFF,
  mergeQaA11y,
  parseQaA11y,
  subscribeA11yPrefs,
  type A11yInfoLike,
  type A11yPrefs,
} from './a11yPrefs';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 강제값 읽기를 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };
const QA_FORCED: Partial<A11yPrefs> | null =
  process.env.EXPO_PUBLIC_QA === '1' ? parseQaA11y(Settings.get('qaA11y')) : null;

/** 투명도 줄이기·명암 높이기·동작 줄이기를 구독한다. ThemeProvider가 한 번 구독하고 useTheme().a11y로 나눠 준다. */
export function useA11yPrefs(): A11yPrefs {
  const [prefs, setPrefs] = useState<A11yPrefs>(A11Y_OFF);
  useEffect(
    () =>
      subscribeA11yPrefs(AccessibilityInfo as unknown as A11yInfoLike, (patch) =>
        setPrefs((p) => ({ ...p, ...patch })),
      ),
    [],
  );
  return useMemo(() => mergeQaA11y(prefs, QA_FORCED), [prefs]);
}

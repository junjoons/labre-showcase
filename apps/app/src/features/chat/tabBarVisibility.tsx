import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

// 탭 바를 내릴지. 탭 묶음(_layout)이 NativeTabs hidden으로 읽고, 대화 화면이 승인 대기 중에 켠다(v3).
const TabBarContext = createContext<{ hidden: boolean; setHidden: (h: boolean) => void }>({
  hidden: false,
  setHidden: () => undefined,
});

export function TabBarVisibilityProvider({
  children,
}: {
  children: (hidden: boolean) => ReactNode;
}) {
  const [hidden, setHidden] = useState(false);
  const value = useMemo(() => ({ hidden, setHidden }), [hidden]);
  return <TabBarContext.Provider value={value}>{children(hidden)}</TabBarContext.Provider>;
}

/** 이 값이 true인 동안 탭 바를 내린다. 화면이 사라지면 되돌린다. */
export function useHideTabBar(hide: boolean): void {
  const { setHidden } = useContext(TabBarContext);
  useEffect(() => {
    setHidden(hide);
    return () => setHidden(false);
  }, [hide, setHidden]);
}

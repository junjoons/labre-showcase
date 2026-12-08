// QA 빌드(EXPO_PUBLIC_QA=1) 전용(D-565). 일반 번들에는 들어가지 않는다(ChatScreen이 정적 분기로 require).
// -qaStepsFixture 장면(StepsNowContext 값이 있을 때)에서 카드가 data.now()로 계산하는 값(일정 등록 카드의 D-day)을
// 시안 기준일로 고정한다. 값이 없으면 그대로 통과.
import { useMemo, type ComponentProps } from 'react';
import { DataProviderRoot, useData } from '../../data';
import type { DataProvider } from '../../data/types';
import { QA_STEPS_CARD_NOW_MS } from './steps/qaStepsScene';
import { StepsNowContext } from './steps/stepsClock';

/** 메서드는 원본에 묶어 부르고 now만 바꾼다. */
function QaClock({ active, children }: { active: boolean; children: React.ReactNode }) {
  const data = useData();
  const clocked = useMemo<DataProvider>(
    () =>
      new Proxy(data, {
        get: (target, key) => {
          if (key === 'now') return () => new Date(QA_STEPS_CARD_NOW_MS);
          const v = Reflect.get(target, key, target) as unknown;
          return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(target) : v;
        },
      }),
    [data],
  );
  return active ? (
    <DataProviderRoot provider={clocked}>{children}</DataProviderRoot>
  ) : (
    <>{children}</>
  );
}

export function QaStepsNowProvider({
  value,
  children,
}: ComponentProps<typeof StepsNowContext.Provider>) {
  return (
    <StepsNowContext.Provider value={value}>
      <QaClock active={value !== null}>{children}</QaClock>
    </StepsNowContext.Provider>
  );
}

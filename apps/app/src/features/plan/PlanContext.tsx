import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Plan } from './model';

interface PlanValue {
  plan: Plan;
  /** Plus는 유지되지만 다음 결제가 없는 해지 예약 상태. */
  cancelled: boolean;
  /** 구독하기: plan 플래그만 바꾼다. 결제는 없다. */
  subscribe: () => void;
  cancel: () => void;
  resume: () => void;
  /** 데이터 삭제 후 새 사용자 상태로 되돌린다. */
  reset: () => void;
}

const PlanContext = createContext<PlanValue | null>(null);

/** initial 기본은 free. 실학생이 구독 중으로 보이면 안 된다. */
export function PlanProvider({
  initial = 'free',
  children,
}: {
  initial?: Plan;
  children: ReactNode;
}) {
  const [plan, setPlan] = useState<Plan>(initial);
  const [cancelled, setCancelled] = useState(false);
  const value = useMemo<PlanValue>(
    () => ({
      plan,
      cancelled,
      subscribe: () => setPlan('plus'),
      cancel: () => setCancelled(true),
      resume: () => setCancelled(false),
      reset: () => {
        setPlan('free');
        setCancelled(false);
      },
    }),
    [plan, cancelled],
  );
  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}

export function usePlan(): PlanValue {
  const v = useContext(PlanContext);
  if (!v) throw new Error('usePlan은 PlanProvider 안에서만 쓴다');
  return v;
}

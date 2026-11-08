import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useData, type AiConsent } from '../../data';
import { useAuth } from '../auth/AuthContext';
import { AI_CONSENT } from './consent';

const ConsentContext = createContext<{
  /** 살아 있는 동의. 없거나 철회했으면 null */
  consent: AiConsent | null;
  /** true면 지금 문구 버전으로 동의, false면 철회. 실패하면 던진다. */
  save: (agree: boolean) => Promise<void>;
} | null>(null);

export function useConsent() {
  const v = useContext(ConsentContext);
  if (!v) throw new Error('ConsentContext 밖');
  return v;
}

/** AI 데이터 공유 동의(D-11). 로그인 상태가 바뀌면 다시 읽는다. 읽기 실패는 동의 없음으로 둔다. */
export function ConsentProvider({ children }: { children: ReactNode }) {
  const data = useData();
  const { status } = useAuth();
  const [consent, setConsent] = useState<AiConsent | null>(null);

  useEffect(() => {
    let alive = true;
    data.getAiConsent().then(
      (c) => alive && setConsent(c),
      () => alive && setConsent(null),
    );
    return () => {
      alive = false;
    };
  }, [data, status]);

  const value = useMemo(
    () => ({
      consent,
      save: async (agree: boolean) =>
        setConsent(await data.setAiConsent(agree ? AI_CONSENT.version : null)),
    }),
    [consent, data],
  );
  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>;
}

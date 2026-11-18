import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { AuthSnapshot, AuthSource } from './authSource';

export type Auth = AuthSnapshot & {
  required: boolean;
  getToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
  subscribe: (listener: () => void) => () => void;
  signInWithApple?: (idToken: string, rawNonce: string) => Promise<void>;
  appleSubject?: () => Promise<string | null>;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ source, children }: { source: AuthSource; children: ReactNode }) {
  const subscribe = useCallback((l: () => void) => source.subscribe(l), [source]);
  const snapshot = useSyncExternalStore(subscribe, () => source.current());
  const value = useMemo<Auth>(
    () => ({
      ...snapshot,
      required: source.required,
      getToken: () => source.getToken(),
      signOut: () => source.signOut(),
      subscribe,
      signInWithApple: source.signInWithApple
        ? (idToken, rawNonce) => source.signInWithApple!(idToken, rawNonce)
        : undefined,
      appleSubject: source.appleSubject ? () => source.appleSubject!() : undefined,
    }),
    [snapshot, source, subscribe],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth는 AuthProvider 안에서만 쓴다');
  return v;
}

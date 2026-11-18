import type { AuthSource } from '../auth/authSource';

/** 로그아웃 직전에 토큰 행을 지우는 세션 출처. 지우기가 실패해도 로그아웃은 한다. */
export function withPushCleanup(base: AuthSource, cleanup: () => Promise<void>): AuthSource {
  return {
    get required() {
      return base.required;
    },
    current: () => base.current(),
    getToken: () => base.getToken(),
    subscribe: (l) => base.subscribe(l),
    signInWithApple: base.signInWithApple
      ? (idToken, rawNonce) => base.signInWithApple!(idToken, rawNonce)
      : undefined,
    appleSubject: base.appleSubject ? () => base.appleSubject!() : undefined,
    signOut: async () => {
      await cleanup().catch(() => undefined);
      await base.signOut();
    },
  };
}

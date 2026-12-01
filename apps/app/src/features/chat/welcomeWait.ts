import { useEffect, useState } from 'react';

// D-250: 가입 직후 대화가 비어 있으면 Labre의 첫 말(워커가 넣는 실제 메시지, D-251)이 올 때까지 최대 8초 동안
// '입력 중' 점을 보인다. 계정 생성 시각은 앱이 갖고 있지 않아 '메시지 0건'만으로 판단한다. 8초가 지나면 오류 문구 없이 평소 빈 화면.
export const WELCOME_WAIT_MS = 8000;

export type WelcomeWait = { since: number | null; over: boolean };
export const WELCOME_WAIT_START: WelcomeWait = { since: null, over: false };

/** messageCount null은 아직 읽기 전. 한 번 끝나면(메시지 도착·시간 초과) 다시 시작하지 않는다 */
export function stepWelcomeWait(
  w: WelcomeWait,
  messageCount: number | null,
  now: number,
): WelcomeWait {
  if (w.over || messageCount === null) return w;
  if (messageCount > 0) return { since: w.since, over: true };
  const since = w.since ?? now;
  if (now - since >= WELCOME_WAIT_MS) return { since, over: true };
  return since === w.since ? w : { since, over: false };
}

export const welcomeWaitLeft = (w: WelcomeWait, now: number): number =>
  w.over || w.since === null ? 0 : Math.max(0, w.since + WELCOME_WAIT_MS - now);

export const showWelcomeWait = (w: WelcomeWait, now: number): boolean =>
  welcomeWaitLeft(w, now) > 0;

/** 점을 켜도 되는지. 실계정(live)·QA 아님·체험 아님이 확정됐을 때만. 체험 학생에게는 워커가 인사를 보내지 않는다(D-253).
 * demo null(읽기 전)은 끈다: 처음 false로 읽었다가 체험으로 바뀌며 점이 켜졌다 꺼지지 않게 */
export const welcomeWaitOn = (live: boolean, qa: boolean, demo: boolean | null): boolean =>
  live && !qa && demo === false;

/** 대화 스냅샷의 메시지 수를 따라 점을 켜고 끈다. enabled가 false면 늘 false */
export function useWelcomeWait(
  enabled: boolean,
  snap: { messages: readonly unknown[] } | null,
): boolean {
  const count = enabled && snap ? snap.messages.length : null;
  const [w, setW] = useState(WELCOME_WAIT_START);
  useEffect(() => {
    setW((prev) => stepWelcomeWait(prev, count, Date.now()));
  }, [count]);
  const left = welcomeWaitLeft(w, Date.now());
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setW((prev) => stepWelcomeWait(prev, count, Date.now())), left + 20);
    return () => clearTimeout(t);
  }, [left > 0, count]); // eslint-disable-line react-hooks/exhaustive-deps
  return enabled && left > 0;
}

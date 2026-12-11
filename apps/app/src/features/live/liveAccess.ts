// 넘겨받기 라이브 뷰 접근. 주소는 조작 권한 그 자체라 메모리에만 두고 저장·로그·공유하지 않는다.
export type LiveAccessMode = 'view' | 'control';

const TASK_ID = /^[\w-]+$/;
const KERNEL_HOST = /^([a-z0-9-]+\.)*(onkernel\.com|kernel\.sh)$/;

/** Kernel 라이브 뷰 호스트(https, 포트 443·8443, onkernel.com·kernel.sh 하위)만 true. WebView 이동 제한에도 쓴다. */
export function isKernelHost(url: string): boolean {
  try {
    const u = new URL(url);
    return (
      u.protocol === 'https:' &&
      u.username === '' &&
      u.password === '' &&
      (u.port === '' || u.port === '8443') &&
      KERNEL_HOST.test(u.hostname)
    );
  } catch {
    return false;
  }
}

/** RPC 결과(text 또는 null)를 WebView에 넣어도 되는 주소로. 빈 값과 호스트 밖은 null. */
export function parseLiveUrl(v: unknown): string | null {
  return typeof v === 'string' && v !== '' && isKernelHost(v) ? v : null;
}

export function liveHref(taskId: string | null | undefined): string {
  return taskId && TASK_ID.test(taskId) ? `/live?task=${taskId}` : '/live';
}

export interface LiveAccessDeps {
  url: string;
  anonKey: string;
  getToken: () => Promise<string | null>;
  fetch?: typeof fetch;
}

/** 주소 받기 결과. none은 서버가 정상으로 답했는데 주소가 없음, error는 못 받음(D-643) */
export type LiveUrlResult = { kind: 'ready'; url: string } | { kind: 'none' } | { kind: 'error' };

/** handoff_live_view RPC. 넘겨받기가 아니거나 남의 작업이거나 만료면 null. 오류도 null이다. */
export async function fetchLiveUrl(
  deps: LiveAccessDeps,
  taskId: string,
  mode: LiveAccessMode,
): Promise<string | null> {
  const r = await fetchLiveUrlResult(deps, taskId, mode);
  return r.kind === 'ready' ? r.url : null;
}

/**
 * fetchLiveUrl과 같은 요청이되 없음과 오류를 가른다.
 * none: 본문이 비었거나 null, 호스트 밖 주소, 잘못된 작업 id(요청 안 보냄).
 * error: 토큰 없음, 네트워크 예외, HTTP 오류, 본문 파싱 실패.
 */
export async function fetchLiveUrlResult(
  deps: LiveAccessDeps,
  taskId: string,
  mode: LiveAccessMode,
): Promise<LiveUrlResult> {
  if (!TASK_ID.test(taskId)) return { kind: 'none' };
  try {
    const token = await deps.getToken();
    if (!token) return { kind: 'error' };
    const doFetch = deps.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
    const res = await doFetch(`${deps.url}/rest/v1/rpc/handoff_live_view`, {
      method: 'POST',
      headers: {
        apikey: deps.anonKey,
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ p_task_id: taskId, p_mode: mode }),
    });
    if (!res.ok) return { kind: 'error' };
    const text = await res.text();
    if (!text) return { kind: 'none' };
    const url = parseLiveUrl(JSON.parse(text));
    return url ? { kind: 'ready', url } : { kind: 'none' };
  } catch {
    return { kind: 'error' };
  }
}

// 가상 학생 발급과 정리. live:e2e와 qa/vault-ui가 같이 쓴다. labre-dev(assertDevUrl)에서만 돈다.
// 학생은 임의 이메일(@labre-live.invalid)과 임의 비밀번호로 만들고, 끝나면 auth 사용자를 지워 행을 cascade로 없앤다.
import { randomBytes } from 'node:crypto';
import { assertDevUrl } from '../../../supabase/live/ref';

export interface Student {
  id: string;
  token: string;
}

export interface Backend {
  url: string;
  anon: string;
  service: string;
}

export function backendOf(env: Record<string, string | undefined>): Backend | null {
  const { SUPABASE_URL: url, SUPABASE_ANON_KEY: anon, SUPABASE_SERVICE_ROLE_KEY: service } = env;
  if (!url || !anon || !service) return null;
  assertDevUrl(url);
  return { url: url.replace(/\/$/, ''), anon, service };
}

export function admin(b: Backend) {
  return (path: string, init: RequestInit = {}) =>
    fetch(`${b.url}${path}`, {
      ...init,
      headers: {
        apikey: b.service,
        authorization: `Bearer ${b.service}`,
        'content-type': 'application/json',
        ...(init.headers as Record<string, string> | undefined),
      },
      signal: AbortSignal.timeout(30_000),
    });
}

export async function rows<T>(call: ReturnType<typeof admin>, path: string): Promise<T[]> {
  const res = await call(`/rest/v1/${path}`);
  if (!res.ok) throw new Error(`조회 실패 ${res.status}: ${path.split('?')[0]}`);
  return (await res.json()) as T[];
}

export async function createStudent(b: Backend, label: string): Promise<Student> {
  const call = admin(b);
  const email = `e2e-${label}-${randomBytes(4).toString('hex')}@labre-live.invalid`;
  const password = randomBytes(18).toString('base64url');
  const created = await call('/auth/v1/admin/users', {
    method: 'POST',
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  const body = (await created.json()) as { id?: string };
  if (!created.ok || !body.id) throw new Error(`가상 학생 생성 실패 (${created.status})`);
  const profile = await call('/rest/v1/profiles', {
    method: 'POST',
    body: JSON.stringify({ id: body.id }),
  });
  if (!profile.ok) throw new Error(`프로필 생성 실패 (${profile.status})`);
  const login = await fetch(`${b.url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: b.anon, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
    signal: AbortSignal.timeout(30_000),
  });
  const session = (await login.json()) as { access_token?: string };
  if (!login.ok || !session.access_token) throw new Error(`로그인 실패 (${login.status})`);
  return { id: body.id, token: session.access_token };
}

/** Storage 파일, Kernel 프로필, 학생(행은 cascade)을 지운다. 하나가 실패해도 나머지는 계속한다 */
export async function deleteStudent(
  b: Backend,
  s: Student,
  kernel?: { deleteProfile(userId: string): Promise<unknown> },
) {
  const call = admin(b);
  const paths = await rows<{ path: string }>(
    call,
    `task_files?select=path&user_id=eq.${s.id}`,
  ).catch(() => []);
  if (paths.length > 0) {
    await call('/storage/v1/object/task-files', {
      method: 'DELETE',
      body: JSON.stringify({ prefixes: paths.map((p) => p.path) }),
    }).catch(() => undefined);
  }
  await kernel?.deleteProfile(s.id).catch(() => undefined);
  await call(`/auth/v1/admin/users/${s.id}`, { method: 'DELETE' }).catch(() => undefined);
}

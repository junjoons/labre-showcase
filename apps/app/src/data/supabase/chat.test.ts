import { describe, expect, it, vi } from 'vitest';
import { subscribeTables, type SocketLike } from './realtime';
import { SupabaseProvider } from './SupabaseProvider';

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
const TOKEN = `${b64({ alg: 'HS256' })}.${b64({ sub: 'u1' })}.sig`;

function make(respond: (url: string) => unknown = () => null, token: string | null = TOKEN) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchFn = vi.fn(async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const body = respond(url);
    return { ok: true, status: 200, text: async () => (body === null ? '' : JSON.stringify(body)) };
  });
  const p = new SupabaseProvider({
    url: 'https://<가림:supabase-주소>',
    anonKey: 'anon',
    getToken: async () => token,
    fetch: fetchFn as unknown as typeof fetch,
    sha256: async () => 'a'.repeat(64),
  });
  return { p, calls };
}

describe('sendMessage', () => {
  it('파일이 없으면 inbound 메시지 행만 쓴다', async () => {
    const { p, calls } = make();
    await p.sendMessage('안녕');
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toContain('/rest/v1/messages');
    expect(JSON.parse(calls[0]!.init.body as string)).toMatchObject({
      user_id: 'u1',
      direction: 'inbound',
      body: '안녕',
    });
  });
  it('첨부는 작업 생성, Storage 업로드, task_files 행, 메시지 순서', async () => {
    const { p, calls } = make((url) => (url.endsWith('/rest/v1/tasks') ? [{ id: 't1' }] : null));
    await p.sendMessage('이거 제출해줘', [{ name: '신청 서.pdf', bytes: new Uint8Array([1, 2]) }]);
    expect(calls.map((c) => c.url.replace('https://<가림:supabase-주소>', '').split('-')[0])).toEqual([
      '/rest/v1/tasks',
      '/storage/v1/object/task',
      '/rest/v1/task_files',
      '/rest/v1/messages',
    ]);
    const upload = calls[1]!.url;
    expect(upload).toMatch(/task-files\/u1\/t1\/[0-9a-f-]{36}-신청_서\.pdf$/);
    const row = JSON.parse(calls[2]!.init.body as string);
    expect(row).toMatchObject({ task_id: 't1', user_id: 'u1', origin: 'attached' });
    expect(row.path).toBe(upload.split('/task-files/')[1]);
    expect(JSON.parse(calls[3]!.init.body as string).card).toEqual({ task_id: 't1' });
  });
  it('세션이 없으면 아무것도 쓰지 않고 던진다', async () => {
    const { p, calls } = make(() => null, null);
    await expect(p.sendMessage('x')).rejects.toThrow();
    expect(calls).toHaveLength(0);
  });
});

describe('loadChat / watchChat', () => {
  it('네 표를 읽어 오래된 순으로 돌려준다', async () => {
    const { p, calls } = make((url) =>
      url.includes('/messages?') ? [{ id: 'm2' }, { id: 'm1' }] : [],
    );
    const s = await p.loadChat();
    expect(calls).toHaveLength(4);
    expect(s.messages.map((m) => m.id)).toEqual(['m1', 'm2']);
  });
  it('네 표를 한 채널로 구독하고 변경을 전달하며 끊기면 알린다', async () => {
    const sent: string[] = [];
    const sock: SocketLike = {
      onopen: null,
      onmessage: null,
      onclose: null,
      send: (d) => void sent.push(d),
      close: () => undefined,
    };
    const onClose = vi.fn();
    const onChange = vi.fn();
    const off = subscribeTables(
      {
        url: 'https://<가림:supabase-주소>',
        anonKey: 'a',
        getToken: async () => 't',
        openSocket: () => sock,
        onClose,
      },
      ['messages', 'tasks', 'approvals', 'task_steps'],
      onChange,
    );
    sock.onopen!();
    await new Promise((r) => setTimeout(r, 0));
    const join = JSON.parse(sent[0]!);
    expect(join.payload.config.postgres_changes.map((c: { table: string }) => c.table)).toEqual([
      'messages',
      'tasks',
      'approvals',
      'task_steps',
    ]);
    sock.onmessage!({
      data: JSON.stringify({
        event: 'postgres_changes',
        payload: { data: { type: 'UPDATE', table: 'approvals', record: { id: 'a1' } } },
      }),
    });
    expect(onChange).toHaveBeenCalledWith({
      table: 'approvals',
      type: 'UPDATE',
      record: { id: 'a1' },
    });
    sock.onclose!();
    expect(onClose).toHaveBeenCalledOnce();
    off();
  });
});

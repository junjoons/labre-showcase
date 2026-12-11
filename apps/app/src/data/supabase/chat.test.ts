import { describe, expect, it, vi } from 'vitest';
import { subscribeTables, type SocketLike } from './realtime';
import { looksLikeSecret } from '../../../../../services/worker/src/interaction/secret';
import { SecretBlockedError, SupabaseProvider } from './SupabaseProvider';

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
  it('파일이 없으면 in 메시지 행만 쓴다', async () => {
    const { p, calls } = make();
    await p.sendMessage('안녕');
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toContain('/rest/v1/messages');
    expect(JSON.parse(calls[0]!.init.body as string)).toMatchObject({
      user_id: 'u1',
      direction: 'in',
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
    // 러너가 작업을 바로 집으므로 수신 루프가 또 만들지 않게 body는 비우고 말은 card에 둔다
    const message = JSON.parse(calls[3]!.init.body as string);
    expect(message).toMatchObject({ direction: 'in', body: null });
    expect(message.card).toEqual({ task_id: 't1', text: '이거 제출해줘' });
    // 실행 에이전트가 file_id를 알 수 있게 목표 글에 적는다
    const goal = JSON.parse(calls[0]!.init.body as string).goal as string;
    expect(goal).toContain(`id=${row.id} 이름=신청 서.pdf`);
  });
  it.each([
    ['첨부 없음', '내 비밀번호는 abc123이야', []],
    [
      '첨부 있음',
      'pw: abc123 로 로그인해 줘',
      [{ name: '신청서.pdf', bytes: new Uint8Array([1]) }],
    ],
    ['파일 이름', '이거 제출해 줘', [{ name: '비번 Qwer!234.txt', bytes: new Uint8Array([1]) }]],
  ])('비밀번호처럼 보이면(%s) 아무것도 쓰지 않고 막는다', async (_n, text, files) => {
    const { p, calls } = make();
    await expect(p.sendMessage(text, files)).rejects.toBeInstanceOf(SecretBlockedError);
    expect(calls).toHaveLength(0);
  });
  it('세션이 없으면 아무것도 쓰지 않고 던진다', async () => {
    const { p, calls } = make(() => null, null);
    await expect(p.sendMessage('x')).rejects.toThrow();
    expect(calls).toHaveLength(0);
  });
});

describe('sendLoginResult', () => {
  const CARD = '<가림:uuid-7>';
  // 014: 학생이 messages에 쓸 수 있는 열
  const ALLOWED = ['id', 'user_id', 'direction', 'body', 'card', 'card_ref', 'created_at'];

  it.each([
    ['saved', '한양대 계정을 연결했어요.'],
    ['cancelled', '나중에 연결할게요.'],
  ] as const)('%s는 고정 글 body와 결과 card 모양의 in 행 하나만 쓴다', async (result, body) => {
    const { p, calls } = make();
    await p.sendLoginResult(CARD, result);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toContain('/rest/v1/messages');
    const row = JSON.parse(calls[0]!.init.body as string);
    expect(row).toEqual({
      user_id: 'u1',
      direction: 'in',
      body,
      card: { type: 'school_login_result', card_id: CARD, result },
      card_ref: `school_login_result:${CARD}`,
    });
    expect(Object.keys(row).every((k) => ALLOWED.includes(k))).toBe(true);
  });
  it.each([
    ['hanyang', 'saved', '한양대 계정을 연결했어요.'],
    ['naver', 'saved', '네이버를 연결했어요.'],
    ['google', 'saved', '구글을 연결했어요.'],
    ['custom', 'saved', '계정을 연결했어요.'],
    ['naver', 'cancelled', '나중에 연결할게요.'],
    ['custom', 'cancelled', '나중에 연결할게요.'],
  ] as const)('%s %s는 사이트별 고정 글 body, card 모양은 그대로', async (site, result, body) => {
    const { p, calls } = make();
    await p.sendLoginResult(CARD, result, site);
    expect(calls).toHaveLength(1);
    const row = JSON.parse(calls[0]!.init.body as string);
    expect(row).toEqual({
      user_id: 'u1',
      direction: 'in',
      body,
      card: { type: 'school_login_result', card_id: CARD, result },
      card_ref: `school_login_result:${CARD}`,
    });
    expect(Object.keys(row).every((k) => ALLOWED.includes(k))).toBe(true);
  });
  it('결과 행에는 아이디·비밀번호·주소가 없다(목록 사이트 주소·도메인 포함)', async () => {
    const { p, calls } = make();
    for (const site of ['hanyang', 'naver', 'google', 'custom'] as const) {
      for (const result of ['saved', 'cancelled'] as const)
        await p.sendLoginResult(CARD, result, site);
    }
    const sent = calls.map((c) => c.init.body as string).join('\n');
    expect(sent).not.toMatch(
      /https?:|\.com|\.ac\.kr|naver\.|google\.|hanyang\.|username|password/i,
    );
  });
  it('목록 밖 site는 아무것도 쓰지 않고 던진다', async () => {
    const { p, calls } = make();
    await expect(
      p.sendLoginResult(CARD, 'saved', 'https://evil.example' as never),
    ).rejects.toThrow();
    await expect(p.sendLoginResult(CARD, 'saved', '__proto__' as never)).rejects.toThrow();
    expect(calls).toHaveLength(0);
  });
  it('카드 id가 uuid가 아니면 아무것도 쓰지 않고 던진다', async () => {
    const { p, calls } = make();
    await expect(p.sendLoginResult('not-a-uuid', 'saved')).rejects.toThrow();
    expect(calls).toHaveLength(0);
  });
  it('세션이 없으면 아무것도 쓰지 않고 던진다', async () => {
    const { p, calls } = make(() => null, null);
    await expect(p.sendLoginResult(CARD, 'saved')).rejects.toThrow();
    expect(calls).toHaveLength(0);
  });
});

describe('postAccountLoginCard', () => {
  const CARD = '<가림:uuid-8>';
  const ALLOWED = ['id', 'user_id', 'direction', 'body', 'card', 'card_ref', 'created_at'];
  const EXPIRES = '2026-12-10T03:00:00.000Z';
  const listed = {
    type: 'school_login',
    site: 'naver',
    card_id: CARD,
    expires_at: EXPIRES,
    variant: 'connect',
    by: 'student',
  } as const;
  const custom = { ...listed, site: 'custom', origin: 'https://lms.example-uni.ac.kr' } as const;

  it('(차) messages에 학생 카드 out 행 하나만 쓴다(id 새 uuid, 앱이 쓸 수 있는 열만)', async () => {
    const { p, calls } = make();
    await p.postAccountLoginCard(listed, '네이버 연결 카드');
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe('https://<가림:supabase-주소>/rest/v1/messages');
    expect(calls[0]!.init.method).toBe('POST');
    const row = JSON.parse(calls[0]!.init.body as string);
    expect(row).toEqual({
      id: expect.stringMatching(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      ),
      user_id: 'u1',
      direction: 'out',
      body: '네이버 연결 카드',
      card: listed,
      card_ref: `school_login:${CARD}`,
    });
    expect(row.id).not.toBe(CARD);
    expect(Object.keys(row).every((k) => ALLOWED.includes(k))).toBe(true);
  });

  it('custom 카드도 body는 고정 글이고 주소는 card에만 있다', async () => {
    const { p, calls } = make();
    await p.postAccountLoginCard(custom, '계정 연결 카드');
    const row = JSON.parse(calls[0]!.init.body as string);
    expect(row.body).toBe('계정 연결 카드');
    expect(row.card.origin).toBe('https://lms.example-uni.ac.kr');
  });

  it.each([
    ['body가 사이트 고정 글이 아님', listed, '네이버 https://nid.naver.com'],
    ['custom body에 주소', custom, 'https://lms.example-uni.ac.kr 연결'],
    ['by student 없음', { ...listed, by: undefined }, '네이버 연결 카드'],
    ['스키마 밖 site', { ...listed, site: 'evil' }, '계정 연결 카드'],
    [
      'custom origin 검사 실패',
      { ...custom, origin: 'http://lms.example-uni.ac.kr' },
      '계정 연결 카드',
    ],
    ['카드 id가 uuid 아님', { ...listed, card_id: 'x' }, '네이버 연결 카드'],
  ])('%s면 쓰지 않고 던진다', async (_name, card, body) => {
    const { p, calls } = make();
    await expect(p.postAccountLoginCard(card as never, body)).rejects.toThrow();
    expect(calls).toHaveLength(0);
  });

  it('권한 오류는 상태 코드만 담아 던진다(응답 본문 버림)', async () => {
    const p = new SupabaseProvider({
      url: 'https://<가림:supabase-주소>',
      anonKey: 'anon',
      getToken: async () => TOKEN,
      fetch: (async () => ({
        ok: false,
        status: 403,
        text: async () => '{"message":"new row violates row-level security policy secret-detail"}',
      })) as unknown as typeof fetch,
    });
    const err = await p.postAccountLoginCard(listed, '네이버 연결 카드').catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).not.toContain('secret-detail');
    expect((err as { status?: number }).status).toBe(403);
  });

  it('세션이 없으면 쓰지 않고 던진다', async () => {
    const { p, calls } = make(() => null, null);
    await expect(p.postAccountLoginCard(listed, '네이버 연결 카드')).rejects.toThrow();
    expect(calls).toHaveLength(0);
  });
});

describe('submitOtp', () => {
  it('대기 중인 otp 카드 행의 evidence에만 값을 쓰고 처리 여부를 돌려준다', async () => {
    const { p, calls } = make(() => [{ id: 'a1' }]);
    await expect(p.submitOtp('a1', '483920')).resolves.toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toContain('/rest/v1/approvals?id=eq.a1&action=eq.otp&status=eq.pending');
    expect(calls[0]!.init.method).toBe('PATCH');
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({ evidence: { code: '483920' } });
  });
  it('이미 닫힌 행이면 false', async () => {
    const { p } = make(() => []);
    await expect(p.submitOtp('a1', '483920')).resolves.toBe(false);
  });
});

describe('loadChat / watchChat', () => {
  it('다섯 표를 읽어 오래된 순으로 돌려준다(단계 기록은 읽지 않음, D-262)', async () => {
    const { p, calls } = make((url) =>
      url.includes('/messages?') ? [{ id: 'm2' }, { id: 'm1' }] : [],
    );
    const s = await p.loadChat();
    expect(calls).toHaveLength(6);
    expect(calls.some((c) => c.url.includes('/work_steps?'))).toBe(true);
    expect(calls.some((c) => c.url.includes('/conversation_state?'))).toBe(true);
    expect(s.typingUntil).toBeNull();
    expect(s.messages.map((m) => m.id)).toEqual(['m1', 'm2']);
  });
  it('work_steps 읽기가 실패해도(404·500) 나머지는 그대로 돌려준다', async () => {
    for (const status of [404, 500]) {
      const p = new SupabaseProvider({
        url: 'https://<가림:supabase-주소>',
        anonKey: 'anon',
        getToken: async () => TOKEN,
        fetch: (async (url: string) => {
          if (url.includes('/work_steps?'))
            return { ok: false, status, text: async () => '{"code":"x"}' };
          const body = url.includes('/messages?')
            ? [{ id: 'm2' }, { id: 'm1' }]
            : url.includes('/conversation_state?')
              ? [{ typing_until: '2026-12-07T01:00:40Z' }]
              : url.includes('/tasks?')
                ? [{ id: 't1' }]
                : url.includes('status=eq.pending')
                  ? [{ id: 'a1' }]
                  : [];
          return { ok: true, status: 200, text: async () => JSON.stringify(body) };
        }) as unknown as typeof fetch,
        sha256: async () => 'a'.repeat(64),
      });
      const s = await p.loadChat();
      expect(s.messages.map((m) => m.id)).toEqual(['m1', 'm2']);
      expect(s.tasks.map((t) => t.id)).toEqual(['t1']);
      expect(s.approvals.map((a) => a.id)).toEqual(['a1']);
      expect(s.typingUntil).toBe('2026-12-07T01:00:40Z');
      expect(s.workSteps).toEqual([]);
    }
  });
  it('정상이면 workSteps를 P2-d 규칙으로 채운다(모르는 행은 버림)', async () => {
    const U = '11111111-1111-4111-8111-111111111111';
    const good = {
      id: 1,
      at: '2026-12-07T01:00:00Z',
      work_ref: `m:${U}`,
      ask_ref: null,
      turn_id: U,
      turn_kind: 'student',
      step_no: 1,
      kind: 'tool_call',
      label: 'read_page',
      state: null,
      item_count: null,
      source_kind: 'student',
      in_message_id: null,
      task_id: null,
    };
    const { p } = make((url) =>
      url.includes('/work_steps?') ? [good, { ...good, id: 2, step_no: 2, kind: 'mystery' }] : [],
    );
    const s = await p.loadChat();
    expect(s.workSteps).toEqual([good]);
  });
  it('watchChat은 다섯 표를 순서대로 구독한다(기존 넷 + work_steps)', () => {
    const sent: string[] = [];
    const sock: SocketLike = {
      onopen: null,
      onmessage: null,
      onclose: null,
      send: (d) => void sent.push(d),
      close: () => undefined,
    };
    const p = new SupabaseProvider({
      url: 'https://<가림:supabase-주소>',
      anonKey: 'anon',
      getToken: async () => TOKEN,
      fetch: (async () => ({ ok: true, status: 200, text: async () => '[]' })) as never,
      sha256: async () => 'a'.repeat(64),
      openSocket: () => sock,
    });
    const off = p.watchChat(() => undefined);
    sock.onopen!();
    return new Promise<void>((r) => setTimeout(r, 0)).then(() => {
      const join = JSON.parse(sent[0]!);
      expect(join.payload.config.postgres_changes.map((c: { table: string }) => c.table)).toEqual([
        'messages',
        'tasks',
        'approvals',
        'conversation_state',
        'work_steps',
      ]);
      off();
    });
  });
  it('승인은 evidence의 카드 조각만 json 경로로 읽는다(화면 캡처 id·identity는 안 읽음, D-243)', async () => {
    const { p, calls } = make(() => []);
    await p.loadChat();
    const pending = calls.find(
      (c) => c.url.includes('/approvals?') && c.url.includes('status=eq.pending'),
    );
    expect(pending!.url).toContain(
      'approvals?select=id,task_id,tier,action,summary,status,created_at,kinds:evidence->kinds,fields:evidence->fields,changed:evidence->changed,ai_submission:evidence->ai_submission,phase:evidence->phase,deadline_at:evidence->deadline_at&status=eq.pending',
    );
    expect(pending!.url).not.toContain('evidence->url');
    expect(pending!.url).not.toContain('screenshot_id');
    expect(pending!.url).not.toContain('identity');
    const order = calls.find((c) => c.url.includes('basis=eq.order'));
    expect(order!.url).toContain(
      'approvals?select=id,task_id,tier,action,summary,status,basis,decided_at,order:evidence->order&basis=eq.order',
    );
  });
  it('지시 허가 기록을 못 읽어도(036 전 DB) 대기 승인은 그대로', async () => {
    const pendingRow = {
      id: 'a1',
      task_id: 't1',
      tier: 'approve',
      action: 'x',
      summary: null,
      status: 'pending',
    };
    const calls: string[] = [];
    const p = new SupabaseProvider({
      url: 'https://<가림:supabase-주소>',
      anonKey: 'anon',
      getToken: async () => TOKEN,
      fetch: (async (url: string) => {
        calls.push(url);
        if (url.includes('basis=eq.order'))
          return { ok: false, status: 400, text: async () => '{"code":"42703"}' };
        const body = url.includes('status=eq.pending') ? [pendingRow] : [];
        return { ok: true, status: 200, text: async () => JSON.stringify(body) };
      }) as unknown as typeof fetch,
      sha256: async () => 'a'.repeat(64),
    });
    const s = await p.loadChat();
    expect(s.approvals).toEqual([pendingRow]);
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

// 워커와 같은 감지기를 앱이 상대 경로로 쓴다(D-36). 값은 지어낸 것이다
describe('looksLikeSecret (앱 전송 전 검사)', () => {
  it.each([
    '비밀번호는 abcd1234!',
    'pw: hunter2',
    'PW=Qwer!234',
    '내 비번 qwer1234야',
    'password Abc!2345',
    '아이디 2021012345 비번 Zx!90abc',
    '비밀번호는\nabcd1234!',
    'id/pw a / b',
  ])('값이 붙으면 막는다: %j', (text) => {
    expect(looksLikeSecret(text)).toBe(true);
  });
  it.each([
    '과목D 출결 알려줘. 결석이 있는지',
    '비밀번호 바꾸는 법 알려줘',
    '로그인이 필요하면 비밀번호를 묻지 말고 보안 로그인 카드를 안내',
    'PW 변경 공지 찾아줘',
    '<가림:uuid-9>',
    'MAT1001',
    'GEN2052-12',
    '2021012345',
    'https://learning.hanyang.ac.kr/courses/12345/assignments',
    'password.pdf',
  ])('값이 없으면 통과한다: %j', (text) => {
    expect(looksLikeSecret(text)).toBe(false);
  });
});

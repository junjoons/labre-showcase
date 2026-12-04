import { describe, expect, it, vi } from 'vitest';
import { readDataConfig, resolveProvider } from './config';
import { subscribeTaskSteps, type SocketLike } from './realtime';
import { SupabaseProvider } from './SupabaseProvider';
import { approvalScope } from '../../features/chat/cards/taskCardModel';

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (role: string) => `${b64({ alg: 'HS256' })}.${b64({ role })}.sig`;

describe('readDataConfig', () => {
  it('기본값은 목이다', () => {
    expect(readDataConfig({})).toEqual({ kind: 'mock' });
    expect(readDataConfig({ EXPO_PUBLIC_SUPABASE_ANON_KEY: jwt('anon') })).toEqual({
      kind: 'mock',
    });
  });
  it('anon 키로 supabase를 고른다', () => {
    const c = readDataConfig({
      EXPO_PUBLIC_DATA_PROVIDER: 'supabase',
      EXPO_PUBLIC_SUPABASE_URL: 'https://<가림:supabase-주소>/',
      EXPO_PUBLIC_SUPABASE_ANON_KEY: jwt('anon'),
    });
    expect(c).toMatchObject({ kind: 'supabase', url: 'https://<가림:supabase-주소>' });
  });
  it('service role과 비밀 키는 거부한다', () => {
    const base = {
      EXPO_PUBLIC_DATA_PROVIDER: 'supabase',
      EXPO_PUBLIC_SUPABASE_URL: 'https://<가림:supabase-주소>',
    };
    expect(() =>
      readDataConfig({ ...base, EXPO_PUBLIC_SUPABASE_ANON_KEY: jwt('service_role') }),
    ).toThrow();
    expect(() =>
      readDataConfig({ ...base, EXPO_PUBLIC_SUPABASE_ANON_KEY: 'sb_secret_abc' }),
    ).toThrow();
  });
  it('키나 URL이 없으면 거부한다', () => {
    expect(() => readDataConfig({ EXPO_PUBLIC_DATA_PROVIDER: 'supabase' })).toThrow();
    expect(() =>
      readDataConfig({
        EXPO_PUBLIC_DATA_PROVIDER: 'supabase',
        EXPO_PUBLIC_SUPABASE_URL: 'http://evil.example',
        EXPO_PUBLIC_SUPABASE_ANON_KEY: jwt('anon'),
      }),
    ).toThrow();
  });
});

function fakeSocket() {
  const sent: string[] = [];
  const s: SocketLike & { closed: boolean } = {
    onopen: null,
    onmessage: null,
    onclose: null,
    closed: false,
    send: (d) => void sent.push(d),
    close() {
      this.closed = true;
    },
  };
  return { s, sent };
}

describe('subscribeTaskSteps', () => {
  it('작업 필터로 join하고 INSERT만 전달한다', async () => {
    const { s, sent } = fakeSocket();
    const steps: unknown[] = [];
    const off = subscribeTaskSteps(
      {
        url: 'https://<가림:supabase-주소>',
        anonKey: 'anon',
        getToken: async () => 'jwt',
        openSocket: () => s,
      },
      't1',
      (x) => steps.push(x),
    );
    s.onopen!();
    await Promise.resolve();
    await Promise.resolve();
    const join = JSON.parse(sent[0]!);
    expect(join.event).toBe('phx_join');
    expect(join.payload.access_token).toBe('jwt');
    expect(join.payload.config.postgres_changes[0].filter).toBe('task_id=eq.t1');

    s.onmessage!({ data: 'not json' });
    s.onmessage!({ data: JSON.stringify({ event: 'phx_reply', payload: {} }) });
    s.onmessage!({
      data: JSON.stringify({
        event: 'postgres_changes',
        payload: {
          data: {
            type: 'INSERT',
            record: { id: 7, task_id: 't1', action: 'click', created_at: 'z' },
          },
        },
      }),
    });
    expect(steps).toEqual([
      {
        id: 7,
        taskId: 't1',
        action: 'click',
        target: null,
        result: null,
        screenshotId: null,
        createdAt: 'z',
      },
    ]);
    off();
    expect(s.closed).toBe(true);
  });
});

function provider(respond: (url: string, init: RequestInit) => unknown) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchFn = vi.fn(async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const body = respond(url, init);
    return { ok: true, status: 200, text: async () => (body === null ? '' : JSON.stringify(body)) };
  });
  const p = new SupabaseProvider({
    url: 'https://<가림:supabase-주소>',
    anonKey: 'anon',
    getToken: async () => 'user-jwt',
    fetch: fetchFn as unknown as typeof fetch,
  });
  return { p, calls };
}

describe('SupabaseProvider 기억(D-58)', () => {
  it('memories와 profiles 설정 값을 읽어 화면 모양으로 바꾼다', async () => {
    const { p, calls } = provider((url) =>
      url.includes('/memories?')
        ? [
            {
              seq: 3,
              kind: 'rule',
              body: '답은 짧게',
              scope: 'global',
              source: 'explicit',
              created_at: '2026-11-09T01:00:00Z',
              origin: 'card_pick',
              created_by: 'fact_tool',
            },
            {
              seq: 4,
              kind: 'weird',
              body: '버린다',
              scope: 'global',
              source: 'explicit',
              created_at: 'z',
            },
          ]
        : [{ deadline_line: '{title} · {due}', reply_tone: 'banmal' }],
    );
    const o = await p.getMemories();
    expect(o.items).toEqual([
      {
        seq: 3,
        kind: 'rule',
        body: '답은 짧게',
        scope: 'global',
        source: 'explicit',
        createdAt: '2026-11-09T01:00:00Z',
        origin: 'card_pick',
        createdBy: 'fact_tool',
      },
    ]);
    expect(o.settings).toEqual({ deadlineLine: '{title} · {due}', replyTone: 'banmal' });
    expect(calls.map((c) => c.url.split('?')[0])).toEqual([
      'https://<가림:supabase-주소>/rest/v1/memories',
      'https://<가림:supabase-주소>/rest/v1/profiles',
    ]);
  });
  it('프로필 행이 없으면 설정은 기본값', async () => {
    const { p } = provider((url) => (url.includes('/memories?') ? [] : []));
    expect((await p.getMemories()).settings).toEqual({ deadlineLine: null, replyTone: 'haeyo' });
  });
  it('지우기·되돌리기·전부 지우기는 RPC 이름과 인자로 부른다', async () => {
    const { p, calls } = provider(() => null);
    await p.deleteMemory(5);
    await p.restoreMemory(5);
    await p.deleteAllMemories();
    expect(calls.map((c) => c.url)).toEqual([
      'https://<가림:supabase-주소>/rest/v1/rpc/memory_user_delete',
      'https://<가림:supabase-주소>/rest/v1/rpc/memory_user_restore',
      'https://<가림:supabase-주소>/rest/v1/rpc/memory_user_delete_all',
    ]);
    expect(calls.map((c) => JSON.parse(c.init.body as string))).toEqual([
      { p_seq: 5 },
      { p_seq: 5 },
      { p_confirm: '기억 모두 지우기' },
    ]);
  });
  it('RPC가 실패하면 던진다(화면이 행을 되살린다)', async () => {
    const p = new SupabaseProvider({
      url: 'https://<가림:supabase-주소>',
      anonKey: 'anon',
      getToken: async () => 'user-jwt',
      fetch: (async () => ({
        ok: false,
        status: 404,
        text: async () => '',
      })) as unknown as typeof fetch,
    });
    await expect(p.deleteMemory(1)).rejects.toThrow('404');
    await expect(p.restoreMemory(1)).rejects.toThrow('404');
  });
});

describe('SupabaseProvider 루틴(D-60)', () => {
  it('routines를 읽어 화면 모양으로 바꾼다(켜짐·꺼짐만 요청, 시작 시각은 분까지)', async () => {
    const { p, calls } = provider(() => [
      {
        seq: 2,
        title: '주간 마감 알림',
        trigger_type: 'recurring',
        run_at: null,
        rrule: 'FREQ=WEEKLY;BYDAY=MO',
        dtstart_local: '2026-11-09T09:00:00',
        event_offset: null,
        event_filter: null,
        action: { type: 'briefing', content: 'deadlines_week' },
        status: 'active',
        next_run_at: '2026-11-16T00:00:00Z',
      },
    ]);
    const r = await p.getRoutines();
    expect(r).toEqual([
      {
        seq: 2,
        title: '주간 마감 알림',
        trigger_type: 'recurring',
        run_at: null,
        rrule: 'FREQ=WEEKLY;BYDAY=MO',
        dtstart_local: '2026-11-09T09:00',
        event_offset: null,
        event_filter: null,
        action: { type: 'briefing', content: 'deadlines_week' },
        status: 'active',
        nextRunAt: '2026-11-16T00:00:00Z',
      },
    ]);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toContain('/rest/v1/routines?');
    expect(calls[0]?.url).toContain('status=in.(active,paused)');
  });
  it('행이 없으면 빈 목록', async () => {
    const { p } = provider(() => []);
    expect(await p.getRoutines()).toEqual([]);
  });
  it('상태 바꾸기는 RPC 이름과 인자로 부른다', async () => {
    const { p, calls } = provider(() => null);
    await p.setRoutineStatus(3, 'paused');
    await p.setRoutineStatus(3, 'cancelled');
    expect(calls.map((c) => c.url)).toEqual([
      'https://<가림:supabase-주소>/rest/v1/rpc/routine_user_set_status',
      'https://<가림:supabase-주소>/rest/v1/rpc/routine_user_set_status',
    ]);
    expect(calls.map((c) => JSON.parse(c.init.body as string))).toEqual([
      { p_seq: 3, p_status: 'paused' },
      { p_seq: 3, p_status: 'cancelled' },
    ]);
  });
  it('RPC가 실패하면 던진다(화면이 원래 상태로 돌린다)', async () => {
    const p = new SupabaseProvider({
      url: 'https://<가림:supabase-주소>',
      anonKey: 'anon',
      getToken: async () => 'user-jwt',
      fetch: (async () => ({
        ok: false,
        status: 400,
        text: async () => '',
      })) as unknown as typeof fetch,
    });
    await expect(p.setRoutineStatus(1, 'paused')).rejects.toThrow('400');
  });
});

describe('SupabaseProvider', () => {
  it('승인 응답은 pending 행만 바꾼다', async () => {
    const { p, calls } = provider(() => [{ id: 'a1' }]);
    expect(await p.respondApproval('a1', 'approved', 'once')).toBe(true);
    expect(calls[0]!.url).toContain('approvals?id=eq.a1&status=eq.pending');
    expect(calls[0]!.init.method).toBe('PATCH');
    expect(JSON.parse(calls[0]!.init.body as string)).toMatchObject({
      status: 'approved',
      scope: 'once',
    });
    expect((calls[0]!.init.headers as Record<string, string>).authorization).toBe(
      'Bearer user-jwt',
    );
  });
  it('승인하면 승인 행을 먼저 쓰고 기다리던 작업을 running으로 돌린다', async () => {
    const { p, calls } = provider((url) =>
      url.includes('approvals') ? [{ id: 'a1', task_id: 't1' }] : null,
    );
    await p.respondApproval('a1', 'approved', 'once');
    expect(calls.map((c) => c.url.split('/rest/v1/')[1])).toEqual([
      'approvals?id=eq.a1&status=eq.pending',
      'tasks?id=eq.t1&status=eq.waiting_approval',
    ]);
    expect(JSON.parse(calls[1]!.init.body as string)).toEqual({ status: 'running' });
  });
  it('거절은 status denied와 scope null로 쓰고 작업도 되돌린다', async () => {
    const { p, calls } = provider((url) =>
      url.includes('approvals') ? [{ id: 'a1', task_id: 't1' }] : null,
    );
    await p.respondApproval('a1', 'denied');
    expect(JSON.parse(calls[0]!.init.body as string)).toMatchObject({
      status: 'denied',
      scope: null,
    });
    expect(calls).toHaveLength(2);
  });
  it('승인 카드의 범위(approvalScope)는 요청 본문에 once로 가고 always는 가지 않는다(워커 resume이 always를 영구 허가로 넓힘)', async () => {
    const { p, calls } = provider(() => [{ id: 'a1' }]);
    await p.respondApproval('a1', 'approved', approvalScope());
    const body = JSON.parse(calls[0]!.init.body as string);
    expect(body.scope).toBe('once');
    expect(body.scope).not.toBe('always');
  });
  it('대화는 단계 기록(task_steps)을 읽지 않고, 넘겨받기 phase·deadline_at을 읽는다(D-262)', async () => {
    const { p, calls } = provider(() => []);
    const snap = await p.loadChat();
    expect(calls.some((c) => c.url.includes('task_steps'))).toBe(false);
    expect('steps' in snap).toBe(false);
    expect(
      calls.some(
        (c) =>
          c.url.includes('approvals?select=') &&
          c.url.includes('phase:evidence->phase,deadline_at:evidence->deadline_at'),
      ),
    ).toBe(true);
  });
  it('이미 결정된 승인은 false', async () => {
    const { p } = provider(() => []);
    expect(await p.respondApproval('a1', 'denied')).toBe(false);
  });
  it('위임 끊기와 모두 삭제는 RPC를 부른다', async () => {
    const { p, calls } = provider(() => null);
    await p.revokeGrants('i1');
    await p.revokeGrants();
    await p.deleteAllData();
    expect(calls.map((c) => c.url.split('/rest/v1/')[1])).toEqual([
      'rpc/revoke_vault_item',
      'rpc/revoke_vault_all',
      'rpc/delete_my_data',
    ]);
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({ p_item_id: 'i1' });
  });
  it('주 조회는 서울 기준으로 변환하고 신고된 항목을 뺀다', async () => {
    const { p } = provider(() => [
      {
        id: 'u1',
        title: '과제',
        course: '전자기학',
        kind: 'lms',
        due_at: '2026-03-06T14:59:00Z',
        reason: 'r',
        response: null,
        notice_items: null,
      },
      {
        id: 'u2',
        title: '빠짐',
        course: null,
        kind: null,
        due_at: '2026-03-06T14:59:00Z',
        reason: null,
        response: 'done',
        notice_items: null,
      },
      {
        id: 'u3',
        title: '변경',
        course: null,
        kind: 'dept',
        due_at: '2026-03-10T01:30:00Z',
        reason: null,
        response: null,
        notice_items: {
          todo: 't',
          evidence: 'q',
          notices: {
            previous_due_at: '2026-03-03T01:30:00Z',
            confidence: '0.9',
            raw_documents: { url: 'u' },
          },
        },
      },
    ]);
    const w = await p.getWeek('2026-03-02');
    expect(w.deadlines.map((d) => [d.id, d.ymd, d.time, d.source])).toEqual([
      ['u1', '2026-03-06', '23:59', 'LMS'],
    ]);
    expect(w.changes[0]).toMatchObject({ id: 'u3', previous: '2026-03-03', originalUrl: 'u' });
  });
  it('주 조회는 LMS 과제·토론 칸(020)을 읽고 제출 완료 행을 뺀다(D-74)', async () => {
    const lms = {
      course: '가짜과목',
      kind: 'lms',
      due_at: '2026-03-06T14:59:00Z',
      reason: null,
      response: null,
      notice_items: null,
    };
    const { p, calls } = provider(() => [
      {
        ...lms,
        id: 'a1',
        title: '가짜 과제',
        status: '확정',
        item_type: 'assignment',
        opens_at: '2026-03-04T15:00:00Z',
        submitted: false,
        lms_url: 'https://lms.example.com/courses/1/assignments/2',
        duration_sec: null,
      },
      {
        ...lms,
        id: 'd1',
        title: '가짜 토론',
        status: '확정',
        item_type: 'discussion',
        opens_at: null,
        submitted: false,
        lms_url: 'https://lms.example.com/courses/1/discussion_topics/3',
        duration_sec: null,
      },
      {
        ...lms,
        id: 'done1',
        title: '제출한 과제',
        status: '완료',
        item_type: 'assignment',
        opens_at: null,
        submitted: true,
        lms_url: 'https://lms.example.com/courses/1/assignments/4',
        duration_sec: null,
      },
      {
        ...lms,
        id: 'v1',
        title: '가짜 영상',
        status: '확정',
        reason: '출결 반영',
        item_type: null,
        opens_at: null,
        submitted: false,
        lms_url: 'javascript:alert(1)',
        duration_sec: 3120,
      },
      // 020 이전 서버: 새 칸이 없다
      { ...lms, id: 'old1', title: '예전 행', status: '확정' },
    ]);
    const w = await p.getWeek('2026-03-02');
    expect(calls[0]!.url).toContain(
      'user_items?select=id,title,course,kind,due_at,reason,response,status,item_type,opens_at,submitted,lms_url,duration_sec,due_time_unknown,notice_items(',
    );
    expect(w.deadlines.map((d) => d.id)).toEqual(['a1', 'd1', 'v1', 'old1']);
    const [a1, d1, v1, old1] = w.deadlines;
    expect(a1).toMatchObject({
      itemKind: 'assignment',
      opensAt: '2026-03-04T15:00:00Z',
      originalUrl: 'https://lms.example.com/courses/1/assignments/2',
    });
    expect(a1!.minutes).toBeUndefined();
    expect(d1).toMatchObject({ itemKind: 'discussion' });
    expect(d1!.opensAt).toBeUndefined();
    // 영상 길이는 영상만, https가 아닌 주소는 열 수 없게 비운다
    expect(v1).toMatchObject({ itemKind: 'video', minutes: 52, originalUrl: '' });
    expect(old1).toMatchObject({ originalUrl: '' });
    expect(old1!.itemKind).toBeUndefined();
    expect(old1!.minutes).toBeUndefined();
  });
  it('시각 미정(due_time_unknown) 칸이 true면 timeUnknown, 칸이 없거나 false면 없다', async () => {
    const row = {
      id: 'o1',
      title: '구두 퀴즈',
      course: '회로이론',
      kind: 'oral',
      due_at: '2026-03-25T14:59:00Z',
      reason: '수업 중 말한 공지',
      response: null,
      notice_items: null,
    };
    const { p } = provider(() => [
      { ...row, due_time_unknown: true },
      { ...row, id: 'o2', due_time_unknown: false },
      { ...row, id: 'o3' },
    ]);
    const w = await p.getWeek('2026-03-23');
    expect(w.deadlines.map((d) => [d.id, d.source, d.timeUnknown])).toEqual([
      ['o1', '구두', true],
      ['o2', '구두', undefined],
      ['o3', '구두', undefined],
    ]);
    expect(w.deadlines[0]).toMatchObject({ ymd: '2026-03-25', time: '23:59' });
  });
  it('학생이 직접 알려 준 마감(kind student)은 출처 직접으로 들어가고, 폐기·완료는 빠지며, 모르는 kind는 학과로 남는다(D-330)', async () => {
    const base = {
      title: '동아리 발표 준비',
      course: null,
      kind: 'student',
      due_at: '2026-03-25T14:59:00Z',
      reason: '직접 추가한 마감',
      response: null,
      status: '확정',
      notice_items: null,
    };
    const { p } = provider(() => [
      { ...base, id: 's1', due_time_unknown: true },
      { ...base, id: 's2', due_time_unknown: false },
      { ...base, id: 's-discarded', status: '폐기' },
      { ...base, id: 's-done', status: '완료' },
      { ...base, id: 'u-unknown', kind: 'unknown_kind' },
      { ...base, id: 'u-null', kind: null },
    ]);
    const w = await p.getWeek('2026-03-23');
    expect(w.deadlines.map((d) => [d.id, d.source, d.timeUnknown])).toEqual([
      ['s1', '직접', true],
      ['s2', '직접', undefined],
      ['u-unknown', '학과', undefined],
      ['u-null', '학과', undefined],
    ]);
    expect(w.deadlines[0]).toMatchObject({ ymd: '2026-03-25', time: '23:59', originalUrl: '' });
  });
  it('오류 응답은 던진다', async () => {
    const p = new SupabaseProvider({
      url: 'https://<가림:supabase-주소>',
      anonKey: 'a',
      getToken: async () => null,
      fetch: (async () => ({
        ok: false,
        status: 401,
        text: async () => '',
      })) as unknown as typeof fetch,
    });
    await expect(p.deleteAllData()).rejects.toThrow('401');
  });

  it('AI 동의: 살아 있는 행만 동의로 읽고, 기록·철회는 set_ai_consent RPC다', async () => {
    const row = { version: 'v0-draft', consented_at: '2026-11-07T01:00:00Z', revoked_at: null };
    let current: unknown[] = [];
    const { p, calls } = provider((url) => (url.includes('ai_consents') ? current : null));
    expect(await p.getAiConsent()).toBeNull();
    current = [row];
    expect(await p.setAiConsent('v0-draft')).toEqual({
      version: 'v0-draft',
      consentedAt: '2026-11-07T01:00:00Z',
    });
    current = [{ ...row, revoked_at: '2026-11-07T02:00:00Z' }];
    expect(await p.setAiConsent(null)).toBeNull();
    expect(calls.map((c) => c.url.split('/rest/v1/')[1]!.split('?')[0])).toEqual([
      'ai_consents',
      'rpc/set_ai_consent',
      'ai_consents',
      'rpc/set_ai_consent',
      'ai_consents',
    ]);
    expect(JSON.parse(calls[1]!.init.body as string)).toEqual({ p_version: 'v0-draft' });
    expect(JSON.parse(calls[3]!.init.body as string)).toEqual({ p_version: null });
  });

  it('마지막 동기화 시각은 user_items 최신 생성과 sources.last_fetched_at 중 늦은 쪽이다', async () => {
    const { p, calls } = provider((url) =>
      url.startsWith('https://<가림:supabase-주소>/rest/v1/user_items')
        ? [{ created_at: '2026-03-03T21:00:00.123456+00:00' }]
        : [{ last_fetched_at: '2026-03-03T22:10:00+00:00' }],
    );
    expect(await p.getLastSync()).toBe('2026-03-03T22:10:00+00:00');
    expect(calls.map((c) => c.url.split('/rest/v1/')[1]!.split('?')[0]).sort()).toEqual([
      'sources',
      'user_items',
    ]);
  });
  it('동기화 기록이 하나도 없으면 null', async () => {
    const { p } = provider(() => []);
    expect(await p.getLastSync()).toBeNull();
  });
});

describe('resolveProvider (목 제공자 fail-open 차단)', () => {
  const full = {
    EXPO_PUBLIC_DATA_PROVIDER: 'supabase',
    EXPO_PUBLIC_SUPABASE_URL: 'https://<가림:supabase-주소>',
    EXPO_PUBLIC_SUPABASE_ANON_KEY: jwt('anon'),
  };
  const release = { qa: false, dev: false };

  it('일반 Release 빌드에서 값이 없으면 목으로 가지 않고 설정 오류', () => {
    expect(resolveProvider({}, release)).toMatchObject({ kind: 'misconfigured' });
    expect(resolveProvider({ EXPO_PUBLIC_DATA_PROVIDER: 'mock' }, release)).toMatchObject({
      kind: 'misconfigured',
    });
    expect(resolveProvider({ EXPO_PUBLIC_SUPABASE_ANON_KEY: jwt('anon') }, release)).toMatchObject({
      kind: 'misconfigured',
    });
  });

  it('일반 Release 빌드에서 값이 있으면 supabase', () => {
    expect(resolveProvider(full, release)).toMatchObject({
      kind: 'supabase',
      url: 'https://<가림:supabase-주소>',
    });
  });

  it('값이 잘못돼도(키·URL 누락, service role) 설정 오류로 막는다', () => {
    expect(resolveProvider({ EXPO_PUBLIC_DATA_PROVIDER: 'supabase' }, release)).toMatchObject({
      kind: 'misconfigured',
    });
    expect(
      resolveProvider({ ...full, EXPO_PUBLIC_SUPABASE_ANON_KEY: jwt('service_role') }, release),
    ).toMatchObject({ kind: 'misconfigured' });
  });

  it('QA 빌드와 개발 모드는 값이 없으면 지금처럼 목', () => {
    expect(resolveProvider({}, { qa: true, dev: false })).toEqual({ kind: 'mock' });
    expect(resolveProvider({}, { qa: false, dev: true })).toEqual({ kind: 'mock' });
  });

  it('QA·개발에서도 값이 있으면 supabase', () => {
    expect(resolveProvider(full, { qa: true, dev: true })).toMatchObject({ kind: 'supabase' });
  });
});

describe('SupabaseProvider 체험·서비스 상태(D-118)', () => {
  it('start_demo와 service_status RPC를 부르고 두 값만 돌려준다', async () => {
    const { p, calls } = provider((url) =>
      url.endsWith('/rpc/service_status') ? { online: false, paused: true } : true,
    );
    await p.startDemo();
    expect(await p.serviceStatus()).toEqual({ online: false, paused: true });
    expect(calls.map((c) => c.url)).toEqual([
      'https://<가림:supabase-주소>/rest/v1/rpc/start_demo',
      'https://<가림:supabase-주소>/rest/v1/rpc/service_status',
    ]);
  });
  it('service_status 모양이 다르면 던진다', async () => {
    const { p } = provider(() => ({ online: 'yes' }));
    await expect(p.serviceStatus()).rejects.toThrow();
  });
  it('프로필 demo 열을 읽는다', async () => {
    const { p } = provider(() => [{ department: null, grade: null, demo: true }]);
    expect((await p.getProfile()).demo).toBe(true);
  });
  it('D-250: 학과·학년 저장은 내 profiles 행 하나에 고른 열만 PATCH한다(새 표·RPC 없음)', async () => {
    const tok = `${btoa(JSON.stringify({ alg: 'HS256' }))}.${btoa(JSON.stringify({ sub: 'u-1' }))}.sig`;
    const calls: { url: string; init: RequestInit }[] = [];
    const p = new SupabaseProvider({
      url: 'https://<가림:supabase-주소>',
      anonKey: 'anon',
      getToken: async () => tok,
      fetch: (async (url: string, init: RequestInit) => {
        calls.push({ url, init });
        return { ok: true, status: 204, text: async () => '' };
      }) as unknown as typeof fetch,
    });
    await p.saveProfile({ department: '전자공학부', grade: 2 });
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe('https://<가림:supabase-주소>/rest/v1/profiles?id=eq.u-1');
    expect(calls[0]!.init.method).toBe('PATCH');
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({
      department: '전자공학부',
      grade: 2,
    });
    await p.saveProfile({ grade: 1 });
    expect(JSON.parse(calls[1]!.init.body as string)).toEqual({ grade: 1 });
  });
});

describe('SupabaseProvider 계정 삭제(D-229)', () => {
  const CODE = 'c0de.fake-apple-authorization-code-0001';
  it('request_account_deletion RPC를 부르고 코드는 그 요청 본문의 p_apple_code로만 간다', async () => {
    const { p, calls } = provider(() => 'queued');
    await p.requestAccountDeletion(CODE);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe('https://<가림:supabase-주소>/rest/v1/rpc/request_account_deletion');
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({ p_apple_code: CODE });
    // 주소·헤더에는 코드가 없다
    expect(calls[0]!.url).not.toContain(CODE);
    expect(JSON.stringify(calls[0]!.init.headers)).not.toContain(CODE);
  });
  it('실패하면 던지고, 오류 메시지에 코드와 응답 본문을 싣지 않는다', async () => {
    const p = new SupabaseProvider({
      url: 'https://<가림:supabase-주소>',
      anonKey: 'a',
      getToken: async () => null,
      fetch: (async () => ({
        ok: false,
        status: 500,
        text: async () => CODE,
      })) as unknown as typeof fetch,
    });
    const err = (await p.requestAccountDeletion(CODE).catch((e: Error) => e)) as Error;
    expect(err).toBeInstanceOf(Error);
    expect(err.message).toContain('500');
    expect(err.message).not.toContain(CODE);
  });
});

describe('SupabaseProvider 오늘 사용량(D-252)', () => {
  const path = (u: string) => decodeURIComponent(u.split('/rest/v1/')[1]!);
  const respond = (usage: unknown, tasks: unknown) => (url: string) =>
    url.includes('/student_usage_daily?') ? usage : tasks;

  it('오늘(서울) 행의 정해진 열만 읽고 웹 작업은 tasks 표에서 센다', async () => {
    const { p, calls } = provider(
      respond(
        [{ anthropic_usd: 1.2, stt_seconds: '600.5', notes_usd: 0.4 }],
        [{ id: 'a' }, { id: 'b' }],
      ),
    );
    vi.spyOn(p, 'now').mockReturnValue(new Date('2026-12-01T03:00:00Z'));
    expect(await p.getUsageToday()).toEqual({
      aiUsd: 1.2,
      sttSeconds: 600.5,
      notesUsd: 0.4,
      webTasks: 2,
    });
    const urls = calls.map((c) => path(c.url)).sort();
    expect(urls).toEqual([
      'student_usage_daily?select=anthropic_usd,stt_seconds,notes_usd&day=eq.2026-12-01&limit=1',
      'tasks?select=id&kind=eq.agent&created_at=gte.2026-11-30T15:00:00.000Z',
    ]);
    expect(urls.join(' ')).not.toMatch(/last_error|cap_notice|select=\*|tasks&|,tasks/);
  });

  it('기기 시간대가 달라도 서울 날짜로 오늘을 구한다', async () => {
    const tz = process.env.TZ;
    process.env.TZ = 'America/Los_Angeles';
    try {
      const { p, calls } = provider(respond([], []));
      // LA로는 11/30 저녁, 서울로는 12/1 오후
      vi.spyOn(p, 'now').mockReturnValue(new Date('2026-12-01T05:30:00Z'));
      await p.getUsageToday();
      const urls = calls.map((c) => path(c.url)).join(' ');
      expect(urls).toContain('day=eq.2026-12-01');
      expect(urls).toContain('created_at=gte.2026-11-30T15:00:00.000Z');
    } finally {
      process.env.TZ = tz;
    }
  });

  it('서울 자정 직후는 새 날이다', async () => {
    const { p, calls } = provider(respond([], []));
    vi.spyOn(p, 'now').mockReturnValue(new Date('2026-11-30T15:00:01Z'));
    await p.getUsageToday();
    expect(calls.map((c) => path(c.url)).join(' ')).toContain('day=eq.2026-12-01');
  });

  it('행이 없으면 전부 0', async () => {
    const { p } = provider(respond([], []));
    expect(await p.getUsageToday()).toEqual({ aiUsd: 0, sttSeconds: 0, notesUsd: 0, webTasks: 0 });
  });

  it('읽기 실패·모양이 다르면 던지지 않고 null', async () => {
    const failing = new SupabaseProvider({
      url: 'https://<가림:supabase-주소>',
      anonKey: 'anon',
      getToken: async () => 'user-jwt',
      fetch: (async () => ({
        ok: false,
        status: 500,
        text: async () => '',
      })) as unknown as typeof fetch,
    });
    expect(await failing.getUsageToday()).toBeNull();
    const { p } = provider(respond({ nope: 1 }, []));
    expect(await p.getUsageToday()).toBeNull();
    const { p: p2 } = provider(respond([], null));
    expect(await p2.getUsageToday()).toBeNull();
  });
});

describe('SupabaseProvider 넘겨받기 돌려받기(D-279)', () => {
  const TASK = '<가림:uuid-10>';
  const calls3 = [
    ['handoffTakeOver', 'handoff_take_over'],
    ['handoffTouch', 'handoff_touch'],
    ['handoffFinish', 'handoff_finish'],
  ] as const;

  it.each(calls3)('%s는 %s RPC에 p_task_id만 보내고 결과 boolean을 돌려준다', async (fn, rpc) => {
    const { p, calls } = provider(() => true);
    expect(await p[fn](TASK)).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe(`https://<가림:supabase-주소>/rest/v1/rpc/${rpc}`);
    expect(calls[0]!.init.method).toBe('POST');
    expect(JSON.parse(String(calls[0]!.init.body))).toEqual({ p_task_id: TASK });
  });

  it.each(calls3)('%s: false 응답은 false', async (fn) => {
    const { p } = provider(() => false);
    expect(await p[fn](TASK)).toBe(false);
  });

  it.each(calls3)('%s: 500과 네트워크 오류는 던지지 않고 false', async (fn) => {
    const mk = (f: unknown) =>
      new SupabaseProvider({
        url: 'https://<가림:supabase-주소>',
        anonKey: 'anon',
        getToken: async () => 'user-jwt',
        fetch: f as typeof fetch,
      });
    expect(await mk(async () => ({ ok: false, status: 500, text: async () => '' }))[fn](TASK)).toBe(
      false,
    );
    expect(
      await mk(async () => {
        throw new Error('offline https://<가림:supabase-주소> user-jwt');
      })[fn](TASK),
    ).toBe(false);
  });

  it.each(calls3)('%s: 잘못된 작업 id 모양은 요청 없이 false', async (fn) => {
    const { p, calls } = provider(() => true);
    for (const bad of ['', 'a/b', '../x', 'x?y=1', 'a b']) expect(await p[fn](bad)).toBe(false);
    expect(calls).toHaveLength(0);
  });
});

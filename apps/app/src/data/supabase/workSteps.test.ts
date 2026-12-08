import { describe, expect, it, vi } from 'vitest';
import {
  WORK_STEP_KINDS,
  WORK_STEP_SOURCE_KINDS,
  groupWorkSteps,
  mergeStep,
  toWorkStep,
  type WorkStepRow,
} from './workSteps';
import { SupabaseProvider } from './SupabaseProvider';

const T1 = '11111111-1111-4111-8111-111111111111';
const T2 = '22222222-2222-4222-8222-222222222222';
const M1 = 'm:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const M2 = 't:bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function raw(over: Record<string, unknown> = {}) {
  return {
    id: 1,
    at: '2026-12-07T01:00:00.000Z',
    work_ref: M1,
    ask_ref: null,
    turn_id: T1,
    turn_kind: 'student',
    step_no: 1,
    kind: 'tool_call',
    label: 'lms.read',
    state: null,
    item_count: 3,
    source_kind: 'lms',
    in_message_id: null,
    task_id: null,
    ...over,
  };
}
const row = (over: Record<string, unknown> = {}) => toWorkStep(raw(over)) as WorkStepRow;

describe('닫힌 어휘 (서버 047_work_steps.sql과 같은 목록)', () => {
  // 서버 목록: supabase/migrations/047_work_steps.sql의 kind·source_kind check. 바뀌면 이 시험이 먼저 깨진다.
  it('kind', () => {
    expect([...WORK_STEP_KINDS]).toEqual([
      'tool_call',
      'tool_result',
      'arrival',
      'wait',
      'blocked',
      'done',
    ]);
  });
  it('source_kind', () => {
    expect([...WORK_STEP_SOURCE_KINDS]).toEqual([
      'student',
      'lms',
      'web',
      'lecture',
      'task',
      'system',
    ]);
  });
});

describe('toWorkStep', () => {
  it('정상 행을 통과시킨다', () => {
    expect(toWorkStep(raw())).toMatchObject({
      id: 1,
      work_ref: M1,
      turn_id: T1,
      step_no: 1,
      kind: 'tool_call',
      label: 'lms.read',
      item_count: 3,
      source_kind: 'lms',
    });
  });
  it('알 수 없는 kind·source_kind는 null', () => {
    expect(toWorkStep(raw({ kind: 'teleport' }))).toBeNull();
    expect(toWorkStep(raw({ source_kind: 'mars' }))).toBeNull();
  });
  it('필수 칸이 없거나 모양이 틀리면 null', () => {
    expect(toWorkStep(null)).toBeNull();
    expect(toWorkStep('x')).toBeNull();
    expect(toWorkStep(raw({ id: undefined }))).toBeNull();
    expect(toWorkStep(raw({ work_ref: 'x:1' }))).toBeNull();
    expect(toWorkStep(raw({ turn_id: 'nope' }))).toBeNull();
    expect(toWorkStep(raw({ step_no: 0 }))).toBeNull();
    expect(toWorkStep(raw({ at: 'yesterday' }))).toBeNull();
  });
  it('문자열 칸이 코드 모양이 아니면 그 칸만 null', () => {
    const r = toWorkStep(raw({ label: '안녕 하세요', state: 'Wait!', ask_ref: 'A B' }));
    expect(r).toMatchObject({ label: null, state: null, ask_ref: null, kind: 'tool_call' });
  });
  it('알 수 없는 turn_kind·item_count는 null로 바꾼다', () => {
    expect(toWorkStep(raw({ turn_kind: 'alien', item_count: -1 }))).toMatchObject({
      turn_kind: null,
      item_count: null,
    });
  });
});

describe('groupWorkSteps', () => {
  it('빈 입력', () => {
    expect(groupWorkSteps([])).toEqual([]);
  });
  it('일(work_ref)별로 묶고 묶음 안은 시간순으로 세운다', () => {
    const g = groupWorkSteps([
      row({ id: 3, step_no: 2, at: '2026-12-07T01:00:00.000Z', kind: 'tool_result' }),
      row({ id: 1, step_no: 1, at: '2026-12-07T01:00:00.000Z' }),
      row({ id: 2, step_no: 1, turn_id: T2, at: '2026-12-07T00:59:00.000Z' }),
    ]);
    expect(g).toHaveLength(1);
    expect(g[0]!.workRef).toBe(M1);
    expect(g[0]!.steps.map((s) => s.id)).toEqual([2, 1, 3]);
  });
  it('다른 일이 섞여 와도 묶음이 안 섞이고 최근 묶음이 앞에 온다', () => {
    const g = groupWorkSteps([
      row({ id: 1, work_ref: M1, at: '2026-12-07T01:00:00.000Z' }),
      row({ id: 2, work_ref: M2, turn_id: T2, at: '2026-12-07T02:00:00.000Z' }),
      row({ id: 3, work_ref: M1, step_no: 2, at: '2026-12-07T01:30:00.000Z' }),
    ]);
    expect(g.map((x) => x.workRef)).toEqual([M2, M1]);
    expect(g[1]!.steps.map((s) => s.id)).toEqual([1, 3]);
    expect(g[0]!.steps.map((s) => s.id)).toEqual([2]);
  });
  it('상태는 마지막 행에서만 고른다', () => {
    const st = (kind: string) =>
      groupWorkSteps([row({ id: 1 }), row({ id: 2, step_no: 2, kind })])[0]!.status;
    expect(st('done')).toBe('done');
    expect(st('blocked')).toBe('blocked');
    expect(st('wait')).toBe('waiting');
    expect(st('tool_call')).toBe('running');
    expect(st('tool_result')).toBe('running');
    expect(st('arrival')).toBe('running');
  });
  it('같은 (turn_id, step_no) 중복은 하나로 합친다', () => {
    const g = groupWorkSteps([row({ id: 5 }), row({ id: 5 }), row({ id: 6 })]);
    expect(g[0]!.steps).toHaveLength(1);
  });
  it('입력을 바꾸지 않는다', () => {
    const rows = [row({ id: 2, step_no: 2 }), row({ id: 1 })];
    const copy = JSON.stringify(rows);
    groupWorkSteps(rows);
    expect(JSON.stringify(rows)).toBe(copy);
  });
});

describe('mergeStep', () => {
  it('같은 id가 있으면 바꾸고 없으면 더한다', () => {
    const a = row({ id: 1 });
    const merged = mergeStep([a], raw({ id: 1, kind: 'done' }));
    expect(merged).toHaveLength(1);
    expect(merged[0]!.kind).toBe('done');
    expect(mergeStep(merged, raw({ id: 2, step_no: 2 }))).toHaveLength(2);
  });
  it('알 수 없는 kind 행은 무시한다', () => {
    const a = row({ id: 1 });
    expect(mergeStep([a], raw({ id: 2, kind: 'teleport' }))).toEqual([a]);
  });
});

describe('SupabaseProvider.loadWorkSteps', () => {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const TOKEN = `${b64({ alg: 'HS256' })}.${b64({ sub: 'u1' })}.sig`;
  function make(res: { ok: boolean; status: number; text: string } | (() => never)) {
    const urls: string[] = [];
    const fetchFn = vi.fn(async (url: string) => {
      urls.push(url);
      if (typeof res === 'function') return res();
      return { ok: res.ok, status: res.status, text: async () => res.text };
    });
    const p = new SupabaseProvider({
      url: 'https://<가림:supabase-주소>',
      anonKey: 'anon',
      getToken: async () => TOKEN,
      fetch: fetchFn as unknown as typeof fetch,
      sha256: async () => 'a'.repeat(64),
    });
    return { p, urls };
  }

  it('정상 응답이 묶음으로 나온다', async () => {
    const body = JSON.stringify([
      raw({ id: 2, step_no: 2, kind: 'done' }),
      raw({ id: 1 }),
      raw({ id: 3, work_ref: M2, turn_id: T2, at: '2026-12-07T03:00:00.000Z' }),
    ]);
    const { p } = make({ ok: true, status: 200, text: body });
    const groups = groupWorkSteps(await p.loadWorkSteps());
    expect(groups.map((g) => [g.workRef, g.status])).toEqual([
      [M2, 'running'],
      [M1, 'done'],
    ]);
  });
  it.each([
    ['404', { ok: false, status: 404, text: '' }],
    ['500', { ok: false, status: 500, text: 'boom' }],
    ['깨진 JSON', { ok: true, status: 200, text: '{not json' }],
    ['배열이 아님', { ok: true, status: 200, text: '{"a":1}' }],
  ])('%s이면 []', async (_n, res) => {
    const { p } = make(res);
    expect(await p.loadWorkSteps()).toEqual([]);
  });
  it('네트워크 오류도 []', async () => {
    const { p } = make(() => {
      throw new Error('offline');
    });
    expect(await p.loadWorkSteps()).toEqual([]);
  });
  it('알 수 없는 kind·source_kind 행은 버리고 나머지는 남는다', async () => {
    const body = JSON.stringify([
      raw({ id: 1 }),
      raw({ id: 2, step_no: 2, kind: 'teleport' }),
      raw({ id: 3, step_no: 3, source_kind: 'mars' }),
      raw({ id: 4, step_no: 4, kind: 'done' }),
    ]);
    const { p } = make({ ok: true, status: 200, text: body });
    expect((await p.loadWorkSteps()).map((r) => r.id)).toEqual([1, 4]);
  });
  it('주소에 user_id 조건이 없고 limit은 500을 넘지 않는다', async () => {
    const { p, urls } = make({ ok: true, status: 200, text: '[]' });
    await p.loadWorkSteps();
    await p.loadWorkSteps({ limit: 9999 });
    await p.loadWorkSteps({ limit: 20 });
    await p.loadWorkSteps({ limit: 0 });
    expect(urls.every((u) => u.includes('/rest/v1/work_steps?select='))).toBe(true);
    expect(urls.some((u) => u.includes('user_id'))).toBe(false);
    expect(urls.map((u) => u.match(/limit=(\d+)/)![1])).toEqual(['100', '500', '20', '100']);
    expect(urls[0]).toContain('order=at.desc,step_no.desc');
  });
});

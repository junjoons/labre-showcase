import { describe, expect, it, vi } from 'vitest';
import { MockProvider } from './MockProvider';
import { SupabaseProvider } from './supabase/SupabaseProvider';

const clock = { now: () => new Date('2026-03-04T11:12:00+09:00') };

describe('MockProvider.getWeekReminders', () => {
  it('기준 주(3/2)에 매주 반복 1건(과제 확인, 월 09:00)과 한 번짜리 1건(도서관 책 반납, 목 18:00)을 돌려준다', async () => {
    const p = new MockProvider(clock);
    const items = await p.getWeekReminders();
    expect(items).toEqual([
      {
        id: `mock-rem-weekly:at:${new Date('2026-03-02T09:00:00+09:00').toISOString()}`,
        routineId: 'mock-rem-weekly',
        seq: 1,
        title: '과제 확인',
        ymd: '2026-03-02',
        time: '09:00',
        at: new Date('2026-03-02T09:00:00+09:00').toISOString(),
        trigger: 'recurring',
        past: true,
      },
      {
        id: `mock-rem-once:at:${new Date('2026-03-05T18:00:00+09:00').toISOString()}`,
        routineId: 'mock-rem-once',
        seq: 2,
        title: '도서관 책 반납',
        ymd: '2026-03-05',
        time: '18:00',
        at: new Date('2026-03-05T18:00:00+09:00').toISOString(),
        trigger: 'once',
        past: false,
      },
    ]);
  });

  it('다음 주(3/9)에는 매주 반복 1건만 돌려준다', async () => {
    const p = new MockProvider(clock);
    const items = await p.getWeekReminders('2026-03-09');
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      title: '과제 확인',
      ymd: '2026-03-09',
      time: '09:00',
      trigger: 'recurring',
      past: false,
    });
  });
});

describe('SupabaseProvider.getWeekReminders', () => {
  it('routines(active·completed, 필요한 열만)와 주간 routine_runs를 읽어 펼친다', async () => {
    const calls: string[] = [];
    const routines = [
      {
        id: 'u-1',
        seq: 1,
        title: '과제 확인',
        status: 'active',
        trigger_type: 'recurring',
        run_at: null,
        rrule: 'FREQ=WEEKLY;BYDAY=MO',
        dtstart_local: '2026-03-02T09:00:00',
        until_at: null,
      },
      {
        id: 'u-2',
        seq: 2,
        title: '도서관 책 반납',
        status: 'completed',
        trigger_type: 'once',
        run_at: '2026-03-03T09:00:00Z',
        rrule: null,
        dtstart_local: null,
        until_at: null,
      },
    ];
    const runs = [
      {
        routine_id: 'u-1',
        occurrence_key: `at:${new Date('2026-03-02T09:00:00+09:00').toISOString()}`,
        scheduled_for: '2026-03-02T00:00:00Z',
        status: 'sent',
      },
    ];
    const fetchFn = vi.fn(async (url: string) => {
      calls.push(url);
      const body = url.includes('/rest/v1/routines?') ? routines : runs;
      return { ok: true, status: 200, text: async () => JSON.stringify(body) };
    });
    const p = new SupabaseProvider({
      url: 'https://<가림:supabase-주소>',
      anonKey: 'anon',
      getToken: async () => 'user-jwt',
      fetch: fetchFn as unknown as typeof fetch,
    });
    vi.spyOn(p, 'now').mockReturnValue(new Date('2026-03-04T11:12:00+09:00'));

    const out = await p.getWeekReminders('2026-03-02');
    expect(calls).toHaveLength(2);
    expect(calls[0]).toBe(
      'https://<가림:supabase-주소>/rest/v1/routines?select=id,seq,title,status,trigger_type,run_at,rrule,dtstart_local,until_at&status=in.(active,completed)',
    );
    expect(calls[1]).toBe(
      'https://<가림:supabase-주소>/rest/v1/routine_runs?select=routine_id,occurrence_key,scheduled_for,status&scheduled_for=gte.2026-03-01T15:00:00.000Z&scheduled_for=lt.2026-03-08T15:00:00.000Z',
    );
    expect(out.map((x) => [x.routineId, x.ymd, x.time, x.past])).toEqual([
      ['u-1', '2026-03-02', '09:00', true],
      ['u-2', '2026-03-03', '18:00', true],
    ]);
  });
});

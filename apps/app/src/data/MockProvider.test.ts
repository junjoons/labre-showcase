import { describe, expect, it } from 'vitest';
import { MockProvider } from './MockProvider';

const clock = { now: () => new Date('2026-03-04T11:12:00+09:00') };

describe('MockProvider', () => {
  it('3/2 주 샘플로 동작한다', async () => {
    const p = new MockProvider(clock);
    expect((await p.getProfile()).name).toBe('김한양');
    const week = await p.getWeek();
    expect(week.start).toBe('2026-03-02');
    expect(week.deadlines.map((d) => d.id)).toEqual([
      'dl-circuit-w1',
      'dl-course-change',
      'dl-em-hw1',
    ]);
    expect(week.needsCheck).toEqual([]);
    expect((await p.getWeek('2026-03-09')).needsCheck).toHaveLength(1);
  });

  it('해당 안 됨 신고는 목록에서 빼고 되돌리면 복구한다', async () => {
    const p = new MockProvider(clock);
    await p.reportNotApplicable('dl-circuit-w1', 'not-target');
    expect((await p.getWeek()).deadlines.map((d) => d.id)).not.toContain('dl-circuit-w1');
    expect((await p.getDeadline('dl-circuit-w1'))?.reported).toBe('not-target');
    await p.undoReport('dl-circuit-w1');
    expect((await p.getWeek()).deadlines.map((d) => d.id)).toContain('dl-circuit-w1');
    expect((await p.getDeadline('dl-circuit-w1'))?.reported).toBeUndefined();
  });

  it('구두 공지 결정과 되돌리기', async () => {
    const p = new MockProvider(clock);
    await p.decideOralNotice('oral-quiz', 'register');
    expect((await p.getOralNotices())[0]?.decision).toBe('register');
    await p.undoOralDecision('oral-quiz');
    expect((await p.getOralNotices())[0]?.decision).toBeUndefined();
  });

  it('없는 id는 거부한다', async () => {
    const p = new MockProvider(clock);
    await expect(p.reportNotApplicable('nope', 'other')).rejects.toThrow();
  });

  it('AI 동의는 메모리에 남고 null이면 철회된다', async () => {
    const p = new MockProvider(clock);
    expect(await p.getAiConsent()).toBeNull();
    const c = await p.setAiConsent('v0-draft');
    expect(c).toEqual({ version: 'v0-draft', consentedAt: clock.now().toISOString() });
    expect(await p.getAiConsent()).toEqual(c);
    expect(await p.setAiConsent(null)).toBeNull();
    expect(await p.getAiConsent()).toBeNull();
  });

  it('마지막 동기화 시각은 목 데이터의 값이다(데이터 기준일 06:00 서울)', async () => {
    const p = new MockProvider(clock);
    expect(await p.getLastSync()).toBe('2026-03-03T21:00:00Z');
  });

  describe('기억(D-58)', () => {
    const mem = (seq: number) => ({
      seq,
      kind: 'rule' as const,
      body: `기억 ${seq}`,
      scope: 'global',
      source: 'explicit',
      createdAt: '2026-11-09T01:00:00Z',
    });
    const withMemories = () =>
      new MockProvider(clock, undefined, {
        memories: {
          items: [mem(1), mem(2)],
          settings: { deadlineLine: '{title}', replyTone: 'haeyo' },
        },
      });

    it('기본은 비어 있고 설정은 기본값', async () => {
      const o = await new MockProvider(clock).getMemories();
      expect(o.items).toEqual([]);
      expect(o.settings).toEqual({ deadlineLine: null, replyTone: 'haeyo' });
    });
    it('하나 지우고 되돌리면 돌아온다', async () => {
      const p = withMemories();
      await p.deleteMemory(1);
      expect((await p.getMemories()).items.map((m) => m.seq)).toEqual([2]);
      await p.restoreMemory(1);
      expect((await p.getMemories()).items.map((m) => m.seq).sort()).toEqual([1, 2]);
    });
    it('없는 기억 지우기와 지우지 않은 기억 되돌리기는 던진다', async () => {
      const p = withMemories();
      await expect(p.deleteMemory(9)).rejects.toThrow();
      await expect(p.restoreMemory(1)).rejects.toThrow();
    });
    it('24시간이 지나면 되돌릴 수 없다', async () => {
      let now = new Date('2026-11-09T10:00:00Z');
      const p = new MockProvider({ now: () => now }, undefined, {
        memories: { items: [mem(1)], settings: { deadlineLine: null, replyTone: 'haeyo' } },
      });
      await p.deleteMemory(1);
      now = new Date('2026-11-10T10:00:01Z');
      await expect(p.restoreMemory(1)).rejects.toThrow();
    });
    it('전부 지우면 빈 상태', async () => {
      const p = withMemories();
      await p.deleteAllMemories();
      expect((await p.getMemories()).items).toEqual([]);
    });
  });

  describe('루틴(D-60)', () => {
    const routine = (seq: number, status: 'active' | 'paused' = 'active') => ({
      seq,
      title: `알림 ${seq}`,
      trigger_type: 'once' as const,
      run_at: '2026-11-10T06:00:00Z',
      rrule: null,
      dtstart_local: null,
      event_offset: null,
      event_filter: null,
      action: { type: 'notify' as const, content: 'custom' as const, text: `알림 ${seq}` },
      status,
      nextRunAt: '2026-11-10T06:00:00Z',
    });
    const withRoutines = (n = 2) =>
      new MockProvider(clock, undefined, {
        routines: Array.from({ length: n }, (_, i) => routine(i + 1)),
      });

    it('기본은 비어 있다', async () => {
      expect(await new MockProvider(clock).getRoutines()).toEqual([]);
    });
    it('끄고 켜면 상태만 바뀐다', async () => {
      const p = withRoutines();
      await p.setRoutineStatus(1, 'paused');
      expect((await p.getRoutines()).map((r) => r.status)).toEqual(['paused', 'active']);
      await p.setRoutineStatus(1, 'active');
      expect((await p.getRoutines()).map((r) => r.status)).toEqual(['active', 'active']);
    });
    it('지우면 목록에서 빠지고 되돌리면 돌아온다', async () => {
      const p = withRoutines();
      await p.setRoutineStatus(1, 'cancelled');
      expect((await p.getRoutines()).map((r) => r.seq)).toEqual([2]);
      await p.setRoutineStatus(1, 'active');
      expect((await p.getRoutines()).map((r) => r.seq).sort()).toEqual([1, 2]);
    });
    it('없는 번호는 던진다', async () => {
      const p = withRoutines();
      await expect(p.setRoutineStatus(9, 'paused')).rejects.toThrow();
      await expect(p.setRoutineStatus(9, 'cancelled')).rejects.toThrow();
    });
    it('24시간이 지난 취소는 되돌릴 수 없다', async () => {
      let now = new Date('2026-11-09T10:00:00Z');
      const p = new MockProvider({ now: () => now }, undefined, { routines: [routine(1)] });
      await p.setRoutineStatus(1, 'cancelled');
      now = new Date('2026-11-10T10:00:01Z');
      await expect(p.setRoutineStatus(1, 'active')).rejects.toThrow();
    });
    it('켜짐이 10개면 하나 더 켤 수 없다', async () => {
      const items = Array.from({ length: 10 }, (_, i) => routine(i + 1));
      const p = new MockProvider(clock, undefined, { routines: [...items, routine(11, 'paused')] });
      await expect(p.setRoutineStatus(11, 'active')).rejects.toThrow();
    });
  });
});

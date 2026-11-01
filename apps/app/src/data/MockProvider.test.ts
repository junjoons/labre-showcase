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
});

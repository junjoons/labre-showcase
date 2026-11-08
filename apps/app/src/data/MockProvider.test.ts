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
});

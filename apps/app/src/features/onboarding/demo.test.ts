import { describe, expect, it, vi } from 'vitest';
import { MockProvider } from '../../data';
import { DEMO, startDemoFlow } from './demo';

describe('체험 시작 흐름', () => {
  it('확인 시트를 취소하면 start_demo를 부르지 않는다', async () => {
    const startDemo = vi.fn(async () => undefined);
    expect(await startDemoFlow(false, { startDemo })).toBe('cancelled');
    expect(startDemo).not.toHaveBeenCalled();
  });
  it('확인하면 한 번 부르고 started', async () => {
    const startDemo = vi.fn(async () => undefined);
    expect(await startDemoFlow(true, { startDemo })).toBe('started');
    expect(startDemo).toHaveBeenCalledTimes(1);
  });
  it('RPC가 실패하면 failed(온보딩을 넘기지 않는다)', async () => {
    const startDemo = vi.fn(async () => {
      throw new Error('school_linked');
    });
    expect(await startDemoFlow(true, { startDemo })).toBe('failed');
  });
  it('목 제공자는 시작 뒤 프로필이 체험이 된다', async () => {
    const p = new MockProvider({ now: () => new Date('2026-03-04T11:12:00+09:00') });
    expect((await p.getProfile()).demo).toBeFalsy();
    await startDemoFlow(true, p);
    expect((await p.getProfile()).demo).toBe(true);
  });
  it('시트 문구는 정직하게 실제 접속이 없음과 되돌리는 법을 말한다', () => {
    expect(DEMO.sheetBody).toContain('실제 학교 사이트에는 접속하지 않아요');
    expect(DEMO.sheetBody).toContain('계정을 지우고 다시 가입');
  });
});

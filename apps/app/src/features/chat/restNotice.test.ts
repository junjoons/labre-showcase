import { describe, expect, it } from 'vitest';
import { isResting, readResting } from './restNotice';

describe('쉬는 중 판단', () => {
  it('워커가 꺼졌으면 쉬는 중', () => {
    expect(isResting({ online: false, paused: false })).toBe(true);
  });
  it('일시정지면 쉬는 중', () => {
    expect(isResting({ online: true, paused: true })).toBe(true);
  });
  it('켜져 있고 일시정지가 아니면 아니다', () => {
    expect(isResting({ online: true, paused: false })).toBe(false);
  });
  it('읽기 실패는 표시하지 않는다', async () => {
    expect(await readResting(async () => Promise.reject(new Error('net')))).toBe(false);
    expect(await readResting(async () => ({ online: false, paused: false }))).toBe(true);
  });
});

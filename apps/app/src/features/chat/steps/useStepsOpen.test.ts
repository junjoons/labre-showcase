import { describe, expect, it, vi } from 'vitest';
import { createStepsOpenStore } from './useStepsOpen';

describe('createStepsOpenStore', () => {
  it('안 누른 묶음은 null, 누른 값은 work_ref별로 보관한다', () => {
    const s = createStepsOpenStore();
    expect(s.get('w1')).toBeNull();
    s.set('w1', true);
    s.set('w2', false);
    expect(s.get('w1')).toBe(true);
    expect(s.get('w2')).toBe(false);
    expect(s.get('w3')).toBeNull();
  });
  it('값이 바뀔 때만 구독자에게 알린다, 구독을 풀면 알리지 않는다', () => {
    const s = createStepsOpenStore();
    const fn = vi.fn();
    const off = s.subscribe(fn);
    s.set('w1', true);
    s.set('w1', true);
    expect(fn).toHaveBeenCalledTimes(1);
    s.set('w1', false);
    expect(fn).toHaveBeenCalledTimes(2);
    off();
    s.set('w1', true);
    expect(fn).toHaveBeenCalledTimes(2);
  });
  it('다시 읽어도(목록 가상화로 행이 새로 그려져도) 같은 저장소에서 값이 유지된다', () => {
    const s = createStepsOpenStore();
    s.set('w1', false);
    const again = s.get('w1');
    expect(again).toBe(false);
  });
});

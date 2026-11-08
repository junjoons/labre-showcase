import { describe, expect, it } from 'vitest';
import { liveLifecycle } from './liveLifecycle';

describe('liveLifecycle', () => {
  it('keeps the address while inactive', () => {
    expect(liveLifecycle('active', 'inactive')).toEqual({ discard: false, reload: false });
  });
  it('discards on background', () => {
    expect(liveLifecycle('inactive', 'background')).toEqual({ discard: true, reload: false });
    expect(liveLifecycle('active', 'background')).toEqual({ discard: true, reload: false });
  });
  it('reloads only from background to active', () => {
    expect(liveLifecycle('background', 'active')).toEqual({ discard: false, reload: true });
    expect(liveLifecycle('inactive', 'active')).toEqual({ discard: false, reload: false });
  });
  it('discards on unmount', () => {
    expect(liveLifecycle('active', 'unmount')).toEqual({ discard: true, reload: false });
  });
});

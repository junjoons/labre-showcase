import { describe, expect, it } from 'vitest';
import { deletionNotice } from './deletionNoticeStore';

describe('삭제 접수 안내 값', () => {
  it('넣으면 알리고 지우면 비운다', () => {
    let n = 0;
    const off = deletionNotice.subscribe(() => (n += 1));
    expect(deletionNotice.get()).toBeNull();
    deletionNotice.set('접수');
    expect(deletionNotice.get()).toBe('접수');
    deletionNotice.clear();
    deletionNotice.clear();
    expect(deletionNotice.get()).toBeNull();
    expect(n).toBe(2);
    off();
    deletionNotice.set('x');
    expect(n).toBe(2);
    deletionNotice.clear();
  });
});

import { describe, expect, it } from 'vitest';
import { decide, initReview, keyToAction, reduceReview, undo } from './review-logic';

const items = [
  { id: 'c', confidence: 0.9 },
  { id: 'a', confidence: 0.48 },
  { id: 'b', confidence: 0.55 },
];

describe('keyToAction', () => {
  it('maps A E D J K outside inputs', () => {
    const t = { tagName: 'DIV' };
    expect(keyToAction({ key: 'a', target: t })).toBe('approve');
    expect(keyToAction({ key: 'E', target: t })).toBe('edit');
    expect(keyToAction({ key: 'd', target: t })).toBe('discard');
    expect(keyToAction({ key: 'j', target: t })).toBe('next');
    expect(keyToAction({ key: 'k', target: t })).toBe('prev');
    expect(keyToAction({ key: 'x', target: t })).toBeNull();
  });
  it('ignores keys inside inputs, textareas, selects, contenteditable', () => {
    expect(keyToAction({ key: 'a', target: { tagName: 'INPUT' } })).toBeNull();
    expect(keyToAction({ key: 'a', target: { tagName: 'textarea' } })).toBeNull();
    expect(keyToAction({ key: 'd', target: { tagName: 'SELECT' } })).toBeNull();
    expect(
      keyToAction({ key: 'j', target: { tagName: 'DIV', isContentEditable: true } }),
    ).toBeNull();
  });
  it('ignores modifier combos', () => {
    expect(keyToAction({ key: 'a', metaKey: true, target: { tagName: 'DIV' } })).toBeNull();
    expect(keyToAction({ key: 'd', ctrlKey: true })).toBeNull();
  });
});

describe('review state', () => {
  it('orders queue by lowest confidence first', () => {
    const s = initReview(items);
    expect(s.order).toEqual(['a', 'b', 'c']);
    expect(s.currentId).toBe('a');
  });
  it('moves to next pending after a decision, skipping decided ones', () => {
    let s = initReview(items);
    s = reduceReview(s, 'next'); // b
    s = reduceReview(s, 'approve'); // b decided -> c
    expect(s.currentId).toBe('c');
    s = reduceReview(s, 'discard'); // c decided -> wraps to a
    expect(s.currentId).toBe('a');
    expect(s.statuses).toEqual({ a: 'pending', b: 'approved', c: 'discarded' });
  });
  it('stays put when nothing pending remains', () => {
    let s = initReview([{ id: 'x', confidence: 0.5 }]);
    s = decide(s, 'editedApproved');
    expect(s.currentId).toBe('x');
  });
  it('undo restores status and returns to that item', () => {
    let s = initReview(items);
    s = reduceReview(s, 'edit');
    expect(s.currentId).toBe('b');
    s = undo(s);
    expect(s.statuses.a).toBe('pending');
    expect(s.currentId).toBe('a');
    expect(undo(s)).toBe(s);
  });
  it('prev stays at the start of the queue', () => {
    const s = initReview(items);
    expect(reduceReview(s, 'prev')).toBe(s);
  });
});

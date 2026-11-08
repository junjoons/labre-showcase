import { describe, expect, it } from 'vitest';
import { memoryCardSchema } from '../schema/memory';
import {
  PERMISSION_MEMORY_REPLY,
  SECRET_MEMORY_REPLY,
  SENSITIVE_MEMORY_REPLY,
  memoryForgottenMessage,
  memorySavedMessage,
} from './memory';

describe('기억 템플릿(D-57)', () => {
  it('카드 데이터는 스키마를 지난다', () => {
    expect(memoryCardSchema.parse(memorySavedMessage('m12', '답은 짧게').card)).toEqual({
      type: 'memory_saved',
      ref: 'm12',
      body: '답은 짧게',
    });
    expect(memoryCardSchema.parse(memoryForgottenMessage(['m1', 'm2']).card)).toEqual({
      type: 'memory_forgotten',
      refs: ['m1', 'm2'],
      undo: true,
    });
  });

  it('안내 문장은 한 문장 해요체이고 숫자가 없다', () => {
    for (const text of [SENSITIVE_MEMORY_REPLY, SECRET_MEMORY_REPLY, PERMISSION_MEMORY_REPLY]) {
      expect(text).toMatch(/요\.$/);
      expect(text).not.toMatch(/[0-9]|습니다/);
    }
  });
});

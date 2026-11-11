import { describe, expect, it } from 'vitest';
import { memoryCardSchema } from '../schema/memory';
import * as templates from './memory';
import {
  PERMISSION_MEMORY_REPLY,
  SECRET_MEMORY_REPLY,
  SENSITIVE_MEMORY_REPLY,
  memoryForgottenMessage,
} from './memory';

describe('기억 템플릿(D-57)', () => {
  it('카드 데이터는 스키마를 지난다', () => {
    expect(memoryCardSchema.parse(memoryForgottenMessage(['m1', 'm2']).card)).toEqual({
      type: 'memory_forgotten',
      refs: ['m1', 'm2'],
      undo: true,
    });
  });

  it('저장 알림 카드 템플릿은 없고(D-77), 옛 메시지의 memory_saved 카드는 스키마가 계속 받는다', () => {
    expect('memorySavedMessage' in templates).toBe(false);
    expect(memoryCardSchema.parse({ type: 'memory_saved', ref: 'm12', body: '답은 짧게' })).toEqual(
      {
        type: 'memory_saved',
        ref: 'm12',
        body: '답은 짧게',
      },
    );
  });

  it('안내 문장은 한 문장 해요체이고 숫자가 없다', () => {
    for (const text of [SENSITIVE_MEMORY_REPLY, SECRET_MEMORY_REPLY, PERMISSION_MEMORY_REPLY]) {
      expect(text).toMatch(/요\.$/);
      expect(text).not.toMatch(/[0-9]|습니다/);
    }
  });
});

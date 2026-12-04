import { describe, expect, it } from 'vitest';
import {
  isDeadlineLine,
  memoryCardSchema,
  memoryKindSchema,
  memoryOriginSchema,
  memorySchema,
  originFromSource,
  memoryScopeSchema,
  memoryStatusSchema,
  messageSchema,
  profileSchema,
} from './index';

describe('기억 스키마(D-57)', () => {
  it('enum 값이 017 마이그레이션과 같다', () => {
    expect(memoryKindSchema.options).toEqual([
      'rule',
      'like',
      'dislike',
      'pattern',
      'entity',
      'fact',
    ]);
    expect(memoryStatusSchema.options).toEqual([
      'active',
      'pending_review',
      'superseded',
      'expired',
      'archived',
      'deleted',
    ]);
  });

  it('scope는 global, course:<과목>, feature:<이름>만', () => {
    for (const ok of ['global', 'course:과목D', 'feature:deadlines'])
      expect(memoryScopeSchema.safeParse(ok).success, ok).toBe(true);
    for (const bad of ['', 'course:', 'course: x', 'feature:Deadlines', 'all'])
      expect(memoryScopeSchema.safeParse(bad).success, bad).toBe(false);
  });

  it('카드: memory_saved와 memory_forgotten만, 다른 키는 거부', () => {
    expect(memoryCardSchema.parse({ type: 'memory_saved', ref: 'm12', body: '답은 짧게' })).toEqual(
      {
        type: 'memory_saved',
        ref: 'm12',
        body: '답은 짧게',
      },
    );
    expect(
      memoryCardSchema.safeParse({ type: 'memory_forgotten', refs: ['m1', 'm3'], undo: true })
        .success,
    ).toBe(true);
    expect(
      memoryCardSchema.safeParse({ type: 'memory_saved', ref: 'm12', body: '답은 짧게', id: 'x' })
        .success,
    ).toBe(false);
    expect(
      memoryCardSchema.safeParse({ type: 'memory_saved', ref: '12', body: '답' }).success,
    ).toBe(false);
    expect(
      memoryCardSchema.safeParse({ type: 'memory_forgotten', refs: [], undo: true }).success,
    ).toBe(false);
  });

  it('마감 한 줄 형식: 자리표시자와 구분자만, 고정 문구·숫자 금지, {title} 필수', () => {
    for (const ok of [
      '[{course}] {title} · {due} · {video_length}',
      '{title} | {due_relative}',
      '({type}) {title} - {due}',
    ])
      expect(isDeadlineLine(ok), ok).toBe(true);
    for (const bad of [
      '{course} · {due}',
      '{title} 꼭 하기',
      '{title} · 3',
      '{title} {password}',
      '{title}: {due}',
      '{title}'.repeat(20),
      '',
    ])
      expect(isDeadlineLine(bad), bad).toBe(false);
  });

  it('프로필과 메시지에 새 칸(말투·형식, card)이 있고 없어도 된다', () => {
    const base = {
      id: '11111111-1111-4111-8111-111111111111',
      department: '컴퓨터',
      grade: 2,
      created_at: '2026-11-09T00:00:00Z',
    };
    expect(profileSchema.parse(base).reply_tone).toBeUndefined();
    expect(
      profileSchema.parse({ ...base, reply_tone: 'banmal', deadline_line: '{title} · {due}' }),
    ).toMatchObject({ reply_tone: 'banmal', deadline_line: '{title} · {due}' });
    expect(profileSchema.safeParse({ ...base, reply_tone: 'formal' }).success).toBe(false);
    expect(profileSchema.safeParse({ ...base, deadline_line: '{title} 꼭' }).success).toBe(false);
    expect(
      messageSchema.parse({
        id: base.id,
        user_id: base.id,
        direction: 'out',
        body: 'x',
        card_ref: null,
        created_at: base.created_at,
        card: { type: 'memory_saved', ref: 'm1', body: '답은 짧게' },
      }).card,
    ).toEqual({ type: 'memory_saved', ref: 'm1', body: '답은 짧게' });
  });
});

describe('기억 출처(042)', () => {
  const row = {
    seq: 1,
    kind: 'rule',
    body: '답은 짧게',
    slot: 'reply.length',
    scope: 'global',
    status: 'active',
  };
  it('origin 다섯 값만 파싱하고 모르는 값은 거절한다', () => {
    expect(memoryOriginSchema.options).toEqual([
      'student_said',
      'card_pick',
      'code_computed',
      'external',
      'model_inferred',
    ]);
    for (const origin of memoryOriginSchema.options)
      expect(memorySchema.parse({ ...row, origin }).origin).toBe(origin);
    for (const bad of ['explicit', 'inferred', '', 'Student_said', null])
      expect(memorySchema.safeParse({ ...row, origin: bad }).success, String(bad)).toBe(false);
    expect(memorySchema.safeParse(row).success).toBe(false);
  });
  it('옛 source에서 출처를 정한다', () => {
    expect(originFromSource('explicit')).toBe('student_said');
    expect(originFromSource('correction')).toBe('student_said');
    expect(originFromSource('app_edit')).toBe('student_said');
    expect(originFromSource('inferred')).toBe('model_inferred');
  });
});

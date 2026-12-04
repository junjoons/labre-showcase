import { z } from 'zod';

// D-57 기억 P0. 값은 supabase/migrations/017_memories.sql의 enum·check와 같다.

export const memoryKindSchema = z.enum(['rule', 'like', 'dislike', 'pattern', 'entity', 'fact']);
export type MemoryKind = z.infer<typeof memoryKindSchema>;

export const memoryStatusSchema = z.enum([
  'active',
  'pending_review',
  'superseded',
  'expired',
  'archived',
  'deleted',
]);
export type MemoryStatus = z.infer<typeof memoryStatusSchema>;

/** 학생에게 보이는 기억 번호. 학생별 seq 앞에 m을 붙인다 */
export const memoryRefSchema = z.string().regex(/^m[1-9][0-9]{0,5}$/);

/** global, course:<과목>, feature:<이름> */
export const memoryScopeSchema = z
  .string()
  .regex(/^(global|course:\S.{0,99}|feature:[a-z_]{1,40})$/u);

/** 답 말투 설정(profiles.reply_tone) */
export const replyToneSchema = z.enum(['haeyo', 'banmal']);
export type ReplyTone = z.infer<typeof replyToneSchema>;

/** 마감 한 줄 형식의 자리표시자 */
export const DEADLINE_PLACEHOLDERS = [
  'course',
  'title',
  'due',
  'due_relative',
  'video_length',
  'type',
] as const;
export const DEADLINE_LINE_MAX = 120;

/**
 * 마감 한 줄 형식(profiles.deadline_line). 허용 자리표시자와 구분자(공백 | - · [ ] ( ))만 쓴다. 고정 문구·숫자는 안 된다.
 * {title}이 있어야 한다(없으면 항목을 서로 가를 수 없다). 마이그레이션 check는 {title} 요구만 빼고 같다
 */
export function isDeadlineLine(line: string): boolean {
  if (line.length < 1 || line.length > DEADLINE_LINE_MAX) return false;
  if (!line.includes('{title}')) return false;
  const rest = line.replace(new RegExp(`\\{(?:${DEADLINE_PLACEHOLDERS.join('|')})\\}`, 'g'), '');
  return /^[\s|·()[\]-]*$/u.test(rest);
}
export const deadlineLineSchema = z.string().trim().refine(isDeadlineLine);

/** remember 성공 카드(messages.card). 앱 렌더는 D-58 */
export const memorySavedCardSchema = z.strictObject({
  type: z.literal('memory_saved'),
  ref: memoryRefSchema,
  body: z.string().min(2).max(160),
});
/** forget 카드. 되돌리기는 앱이 memory_user_restore로 한다 */
export const memoryForgottenCardSchema = z.strictObject({
  type: z.literal('memory_forgotten'),
  refs: z.array(memoryRefSchema).min(1).max(30),
  undo: z.boolean(),
});
export const memoryCardSchema = z.discriminatedUnion('type', [
  memorySavedCardSchema,
  memoryForgottenCardSchema,
]);
export type MemoryCard = z.infer<typeof memoryCardSchema>;

/** 출처 표시(042). packages/shared/src/facts/origin.ts의 ORIGINS와 같은 낱말 */
export const memoryOriginSchema = z.enum([
  'student_said',
  'card_pick',
  'code_computed',
  'external',
  'model_inferred',
]);
export type MemoryOrigin = z.infer<typeof memoryOriginSchema>;

/** 옛 source에서 출처를 정한다(042 마이그레이션 채우기와 같은 규칙) */
export function originFromSource(source: string): MemoryOrigin {
  return source === 'inferred' ? 'model_inferred' : 'student_said';
}

/** memories 행 모양(042까지). 앱·워커가 읽는 칸만 */
export const memorySchema = z.object({
  seq: z.number().int().positive(),
  kind: memoryKindSchema,
  body: z.string().min(2).max(160),
  slot: z.string().nullable(),
  scope: memoryScopeSchema,
  status: memoryStatusSchema,
  origin: memoryOriginSchema,
});
export type Memory = z.infer<typeof memorySchema>;

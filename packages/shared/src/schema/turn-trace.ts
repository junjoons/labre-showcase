import { z } from 'zod';

// D-357 주인 계정 한정 턴 기록 행. 값은 supabase/migrations/041_turn_traces.sql과 같다.
// 말 글·도구 값·학번·제목은 담지 않는다: 문자열 칸은 모두 짧은 코드 모양만 통과한다.

export const TRACE_CODE = /^[a-z0-9_.:-]{1,80}$/;
export const traceCodeSchema = z.string().regex(TRACE_CODE);

export const turnTraceToolSchema = z.strictObject({
  name: traceCodeSchema,
  ok: z.boolean(),
  code: traceCodeSchema.nullable(),
});
export type TurnTraceTool = z.infer<typeof turnTraceToolSchema>;

const count = z.number().int().nonnegative();

export const turnTraceRowSchema = z.strictObject({
  user_id: z.string().uuid(),
  turn_kind: z.enum(['student', 'event', 'wake']),
  in_message_id: z.string().uuid().nullable(),
  tools: z.array(turnTraceToolSchema),
  gates: z.array(traceCodeSchema),
  codes: z.array(traceCodeSchema).max(60),
  bubble_count: count,
  apology_count: count,
  model_calls: count,
  elapsed_ms: count,
  input_tokens: count,
  cache_read_tokens: count,
  output_tokens: count,
  task_id: z.string().uuid().nullable(),
});
export type TurnTraceRow = z.infer<typeof turnTraceRowSchema>;

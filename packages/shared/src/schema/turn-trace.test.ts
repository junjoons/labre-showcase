import { describe, expect, it } from 'vitest';
import { TRACE_CODE, traceCodeSchema, turnTraceRowSchema } from './turn-trace';

const row = {
  user_id: '00000000-0000-4000-8000-00000000000a',
  turn_kind: 'student',
  in_message_id: null,
  tools: [{ name: 'lms_list', ok: true, code: null }],
  gates: ['apology_cap'],
  codes: ['ok', 'lms.fail:timeout'],
  bubble_count: 2,
  apology_count: 0,
  model_calls: 1,
  elapsed_ms: 1200,
  input_tokens: 900,
  cache_read_tokens: 400,
  output_tokens: 120,
  task_id: null,
};

describe('turn_traces 행 모양(D-357)', () => {
  it('정상 행을 통과시킨다', () => {
    expect(turnTraceRowSchema.safeParse(row).success).toBe(true);
  });
  it('코드 문자열은 소문자·숫자·_.:- 80자 이하만 통과한다', () => {
    expect(TRACE_CODE.source).toBe('^[a-z0-9_.:-]{1,80}$');
    for (const ok of ['a', 'rate_limit', 'lms.fail:timeout', 'a-b']) {
      expect(traceCodeSchema.safeParse(ok).success).toBe(true);
    }
    for (const bad of [
      '',
      'Hello',
      'has space',
      '안녕하세요',
      'a'.repeat(81),
      'a\nb',
      '마감은 내일이에요',
    ]) {
      expect(traceCodeSchema.safeParse(bad).success).toBe(false);
    }
  });
  it('codes·gates·도구 code에도 같은 규칙을 건다', () => {
    expect(turnTraceRowSchema.safeParse({ ...row, codes: ['말 글'] }).success).toBe(false);
    expect(turnTraceRowSchema.safeParse({ ...row, gates: ['Bad Gate'] }).success).toBe(false);
    expect(
      turnTraceRowSchema.safeParse({ ...row, tools: [{ name: 'x', ok: false, code: '한글' }] })
        .success,
    ).toBe(false);
  });
  it('codes는 60개 이하', () => {
    const many = Array.from({ length: 61 }, () => 'a');
    expect(turnTraceRowSchema.safeParse({ ...row, codes: many }).success).toBe(false);
    expect(turnTraceRowSchema.safeParse({ ...row, codes: many.slice(0, 60) }).success).toBe(true);
  });
  it('도구 항목은 {name, ok, code|null}이고 다른 키는 거절한다', () => {
    expect(turnTraceRowSchema.safeParse({ ...row, tools: [{ name: 'x', ok: true }] }).success).toBe(
      false,
    );
    expect(
      turnTraceRowSchema.safeParse({
        ...row,
        tools: [{ name: 'x', ok: true, code: null, args: { q: 1 } }],
      }).success,
    ).toBe(false);
  });
  it('turn_kind와 음수 칸을 거절한다', () => {
    expect(turnTraceRowSchema.safeParse({ ...row, turn_kind: 'other' }).success).toBe(false);
    for (const k of [
      'bubble_count',
      'apology_count',
      'model_calls',
      'elapsed_ms',
      'input_tokens',
      'cache_read_tokens',
      'output_tokens',
    ]) {
      expect(turnTraceRowSchema.safeParse({ ...row, [k]: -1 }).success).toBe(false);
    }
  });
  it('토큰 칸은 정수만, 작업 id는 uuid 모양 또는 null만, 말 글 칸은 없다(D-358)', () => {
    expect(turnTraceRowSchema.safeParse({ ...row, input_tokens: 1.5 }).success).toBe(false);
    expect(
      turnTraceRowSchema.safeParse({ ...row, task_id: '00000000-0000-4000-8000-0000000000bb' })
        .success,
    ).toBe(true);
    expect(turnTraceRowSchema.safeParse({ ...row, task_id: '마감 알려 줘' }).success).toBe(false);
    for (const extra of ['body', 'text', 'bubbles', 'args', 'result']) {
      expect(turnTraceRowSchema.safeParse({ ...row, [extra]: 'x' }).success).toBe(false);
    }
    const { input_tokens: _omit, ...without } = row;
    expect(turnTraceRowSchema.safeParse(without).success).toBe(false);
  });
});

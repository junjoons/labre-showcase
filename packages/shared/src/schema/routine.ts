import { z } from 'zod';

// D-59 루틴 P1. 값은 supabase/migrations/018_routines.sql의 enum·check와 같다.

export const routineTriggerSchema = z.enum(['once', 'recurring', 'event']);
export type RoutineTrigger = z.infer<typeof routineTriggerSchema>;

export const routineStatusSchema = z.enum(['active', 'paused', 'completed', 'cancelled', 'failed']);
export type RoutineStatus = z.infer<typeof routineStatusSchema>;

export const routineRunStatusSchema = z.enum([
  'pending',
  'claimed',
  'sent',
  'skipped',
  'failed',
  'cancelled',
  'awaiting_approval',
]);
export type RoutineRunStatus = z.infer<typeof routineRunStatusSchema>;

/** 이벤트 루틴의 근원. 마감 당일·전날(deadline_due)과 새 마감(deadline_created, P2) */
export const routineEventSourceSchema = z.enum(['deadline_due', 'deadline_created']);
export type RoutineEventSource = z.infer<typeof routineEventSourceSchema>;

/**
 * 이벤트 루틴이 고르는 마감 종류. user_items에는 과제·영상 구분 칸이 없어 all(전부)과 attendance(출결 반영 항목)만 둔다
 */
export const routineItemTypeSchema = z.enum(['all', 'attendance']);
export type RoutineItemType = z.infer<typeof routineItemTypeSchema>;

/** 하는 일. notify는 정해진 때 알림, briefing은 마감 묶음 보내기. task형(브라우저 작업)은 MVP에 없다 */
export const routineActionSchema = z.strictObject({
  type: z.enum(['notify', 'briefing']),
  /** custom: 학생이 준 문구, deadlines_today·deadlines_week: 그날·그 주 마감, deadline_items: 이벤트의 마감 */
  content: z.enum(['custom', 'deadlines_today', 'deadlines_week', 'deadline_items']),
  /** 학생 글에서 그대로 옮긴 짧은 문구(custom일 때) */
  text: z.string().min(1).max(60).optional(),
});
export type RoutineAction = z.infer<typeof routineActionSchema>;

/** 이벤트 루틴의 때. day_offset+time(묶음) 또는 minutes_before(항목마다) 중 하나 */
export const routineEventOffsetSchema = z.union([
  z.strictObject({
    day_offset: z.number().int().min(-7).max(0),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  }),
  z.strictObject({ minutes_before: z.number().int().min(10).max(10080) }),
]);
export type RoutineEventOffset = z.infer<typeof routineEventOffsetSchema>;

export const routineEventFilterSchema = z.strictObject({
  item_types: z.array(routineItemTypeSchema).min(1).max(2),
});
export type RoutineEventFilter = z.infer<typeof routineEventFilterSchema>;

/** 학생에게 보이는 루틴 번호. 학생별 seq 앞에 r을 붙인다 */
export const routineRefSchema = z.string().regex(/^r[1-9][0-9]{0,5}$/);

/** 저장·바꾸기 성공 카드(messages.card). 설명과 다음 실행은 저장된 행에서 템플릿이 만든다. 앱 렌더는 D-60 */
export const routineSavedCardSchema = z.strictObject({
  type: z.literal('routine_saved'),
  ref: routineRefSchema,
  description: z.string().min(1).max(120),
  /** 다음 실행 시각(ISO) 최대 3개 */
  next_runs: z.array(z.string().datetime({ offset: true })).max(3),
  status: z.enum(['active', 'paused']).optional(),
});
/** 취소 카드. 되돌리기는 앱이 routine_user_set_status(seq, 'active')로 한다(24시간) */
export const routineCancelledCardSchema = z.strictObject({
  type: z.literal('routine_cancelled'),
  ref: routineRefSchema,
});
export const routineCardSchema = z.discriminatedUnion('type', [
  routineSavedCardSchema,
  routineCancelledCardSchema,
]);
export type RoutineCard = z.infer<typeof routineCardSchema>;

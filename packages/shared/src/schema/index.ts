import { z } from 'zod';
import { classificationSchema, sourceSchema } from './enums';

export * from './enums';

const id = z.string().uuid();
const ts = z.string().datetime({ offset: true });
const json = z.record(z.string(), z.unknown());

export const profileSchema = z.object({
  id,
  department: z.string().min(1),
  grade: z.number().int().min(1).max(6),
  plan: z.enum(['free', 'plus']).default('free'),
  theme: z.enum(['auto', 'light', 'dark']).default('auto'),
  interests: z.array(z.enum(['장학', '학사·행사', '학생회', '특강'])).default([]),
  created_at: ts,
});
export type Profile = z.infer<typeof profileSchema>;

export const userItemSchema = z.object({
  id,
  user_id: id,
  title: z.string().min(1),
  due_at: ts.nullable(),
  classification: classificationSchema,
  source: sourceSchema,
  source_url: z.string().url().nullable(),
  confidence: z.number().min(0).max(1),
  status: z.enum(['확정', '확인 필요', '폐기']),
  created_at: ts,
});
export type UserItem = z.infer<typeof userItemSchema>;

export const deliverySchema = z.object({
  id,
  user_id: id,
  item_id: id,
  channel: z.string().min(1),
  scheduled_at: ts,
  sent_at: ts.nullable(),
  suppressed_reason: z.string().nullable(),
});
export type Delivery = z.infer<typeof deliverySchema>;

export const messageSchema = z.object({
  id,
  user_id: id,
  direction: z.enum(['in', 'out']),
  body: z.string().nullable(),
  card_ref: z.string().nullable(),
  created_at: ts,
  /** 워커가 수신 행을 집은 시각(D-33). 워커만 쓴다 */
  read_at: ts.nullable().optional(),
});
export type Message = z.infer<typeof messageSchema>;

export const taskStatusSchema = z.enum([
  'queued',
  'running',
  'waiting_approval',
  'waiting_human',
  'done',
  'failed',
  'cancelled',
]);

const count = z.number().int().nonnegative();
const usd = z.number().nonnegative();

/** 작업별 토큰·$ 내역(D-40, tasks.usage). 숫자만 두고 페이지 글·본문은 넣지 않는다 */
export const taskUsageSchema = z.strictObject({
  anthropic: z.strictObject({
    input_tokens: count,
    output_tokens: count,
    cache_read_input_tokens: count,
    cache_creation_input_tokens: count,
    usd,
  }),
  kernel: z.strictObject({ seconds: z.number().nonnegative(), usd }),
});
export type TaskUsage = z.infer<typeof taskUsageSchema>;

export const taskSchema = z.object({
  id,
  user_id: id,
  kind: z.enum(['agent', 'skill', 'scheduled']),
  goal: z.string().nullable(),
  skill: z.string().nullable(),
  params: json.nullable(),
  status: taskStatusSchema.default('queued'),
  model: z.string().nullable(),
  steps: z.number().int().nonnegative().default(0),
  cost_usd: z.number().nonnegative().default(0),
  created_at: ts,
  finished_at: ts.nullable(),
  usage: taskUsageSchema.nullable().optional(),
});
export type Task = z.infer<typeof taskSchema>;

export const taskStepSchema = z.object({
  id: z.number().int().nonnegative(),
  task_id: id,
  action: z.string().min(1),
  target: z.string().nullable(),
  result: z.string().nullable(),
  screenshot_id: z.string().nullable(),
  created_at: ts,
});
export type TaskStep = z.infer<typeof taskStepSchema>;

export const approvalSchema = z.object({
  id,
  task_id: id,
  user_id: id,
  tier: z.enum(['approve', 'human']),
  action: z.string().min(1),
  summary: z.string().nullable(),
  evidence: json.nullable(),
  scope: z.enum(['once', 'task', 'until', 'always']).nullable(),
  status: z.enum(['pending', 'approved', 'denied']).default('pending'),
  decided_at: ts.nullable(),
});
export type Approval = z.infer<typeof approvalSchema>;

export const permissionSchema = z.object({
  id,
  user_id: id,
  site: z.string().min(1),
  action_kind: z.string().min(1),
  until: ts.nullable(),
});
export type Permission = z.infer<typeof permissionSchema>;

export const skillSchema = z.object({
  id,
  school: z.string().min(1),
  site: z.string().min(1),
  name: z.string().min(1),
  version: z.number().int().positive(),
  steps: z.array(z.unknown()),
  verify: z.array(z.unknown()),
  status: z.string().default('active'),
  fail_streak: z.number().int().nonnegative().default(0),
});
export type Skill = z.infer<typeof skillSchema>;

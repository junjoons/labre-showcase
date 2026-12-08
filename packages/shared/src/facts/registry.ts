/**
 * 학생 사실 사전(순수). 사전 안의 칸만 자동 저장한다.
 * 민감 칸(건강·성적·가족)은 일부러 넣지 않는다 — 사전 밖은 자동 저장하지 않는 것이 규칙이다.
 * 출처 엄격도는 칸마다 다르다: 행동의 대상 칸(actionTarget)은 학생이 직접 한 것만, 나머지는 코드 계산·모델 추정도 받고,
 * external은 짧은 구조 값(externalShape)을 가진 칸에만 받는다. 저장 자리가 user_items인 칸은 origin 자리가 없어 model_inferred 불가(마감 칸의 external은 user_items.reason '공지에서 찾음'으로 구분한다, D-515).
 * 칸 이름은 supabase/migrations/017_memories.sql check(^[a-z_]+(\.[a-z_]+)*$, 64자 이하)를 따른다.
 */
import { z } from 'zod';
import { parseOrigin, type Origin } from './origin';

export type FactStorage = 'memories' | 'user_items';
export type FactTtl = 'none' | 'end_of_semester' | 'end_of_week' | 'end_of_today' | 'date';

export interface FactSlot {
  readonly slot: string;
  readonly valueSchema: z.ZodType;
  readonly allowedOrigins: readonly Origin[];
  readonly storage: FactStorage;
  readonly ttl: FactTtl;
  /** 행동(학번 선택·메일 받는 사람·계정·이동 주소)의 대상이 되는 칸. student_said·card_pick만 허용 */
  readonly actionTarget: boolean;
  /** external 출처가 허용되는 칸의 짧은 구조 값 모양. 없으면 external 금지 */
  readonly externalShape?: z.ZodType;
  /** 앱 화면에 쓸 쉬운 말 한 줄 */
  readonly plain: string;
}

/** services/worker/src/store/affiliations.ts validDepartment와 같은 조건: 1~40자, 앞뒤 공백 없음, 숫자 없음 */
const department = z
  .string()
  .refine((v) => v.length >= 1 && [...v].length <= 40 && v === v.trim() && !/[0-9０-９]/.test(v));

const text = z.string().min(1).max(200);

const affiliationValue = z.strictObject({ department });

const deadlineValue = z.strictObject({
  title: text,
  course: text.optional(),
  due_at: z.iso.datetime({ offset: true }),
  due_time_unknown: z.boolean().optional(),
});

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

/** 습관으로 말한 것만("알림은 늘 점심쯤"). 그 알림 하나의 값("점심쯤 알려줘")은 넣지 않는다 */
const timePrefValue = z.strictObject({
  habit: z.literal(true),
  phrase: text,
  time: hhmm,
});

const timePrefExternalShape = z.strictObject({
  habit: z.literal(true),
  phrase: z.string().min(1).max(30),
  time: hhmm,
});

const professorEmailValue = z.strictObject({
  course: text,
  email: z.string().max(254).pipe(z.email()),
});

const courseAliasValue = z.strictObject({ alias: text, course: text });

const channelPrefValue = z.strictObject({ channel: z.enum(['push', 'chat']) });

export const FACT_SLOTS: readonly FactSlot[] = [
  {
    slot: 'school.hanyang.affiliation',
    valueSchema: affiliationValue,
    allowedOrigins: ['student_said', 'card_pick'],
    actionTarget: true,
    storage: 'memories',
    ttl: 'none',
    plain: '한양대 학과·학번 선택',
  },
  {
    slot: 'deadline.student',
    valueSchema: deadlineValue,
    // external은 권한 판정(interaction/permit.ts)이 오염 상태로 정한 마감만(D-515, memory/fact-record.ts의 permitLabel). 판정이 없으면 문이 거절한다. 행동 대상이 아니고 출처 순위는 그대로 낮다
    allowedOrigins: ['student_said', 'card_pick', 'code_computed', 'external'],
    actionTarget: false,
    externalShape: deadlineValue,
    storage: 'user_items',
    ttl: 'date',
    plain: '직접 알려준 마감',
  },
  {
    slot: 'reminder.time_pref',
    valueSchema: timePrefValue,
    allowedOrigins: ['student_said', 'card_pick', 'code_computed', 'model_inferred', 'external'],
    actionTarget: false,
    externalShape: timePrefExternalShape,
    storage: 'memories',
    ttl: 'end_of_semester',
    plain: '알림을 늘 받고 싶은 시각(습관으로 말한 것만, 그 알림 하나의 시각은 제외)',
  },
  {
    slot: 'contact.professor_email',
    valueSchema: professorEmailValue,
    allowedOrigins: ['student_said', 'card_pick'],
    actionTarget: true,
    storage: 'memories',
    ttl: 'end_of_semester',
    plain: '교수님 이메일 주소',
  },
  {
    slot: 'course.alias',
    valueSchema: courseAliasValue,
    allowedOrigins: ['student_said', 'card_pick', 'code_computed', 'model_inferred'],
    actionTarget: false,
    storage: 'memories',
    ttl: 'end_of_semester',
    plain: '과목을 부르는 줄임말',
  },
  {
    slot: 'channel.pref',
    valueSchema: channelPrefValue,
    allowedOrigins: ['student_said', 'card_pick', 'code_computed', 'model_inferred'],
    actionTarget: false,
    storage: 'memories',
    ttl: 'none',
    plain: '알림을 받을 곳(푸시 또는 채팅)',
  },
];

/** 사전 밖 칸은 undefined */
export function lookupSlot(slot: string): FactSlot | undefined {
  return FACT_SLOTS.find((s) => s.slot === slot);
}

export type FactCheck =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'unknown_slot' | 'bad_value' | 'origin_not_allowed' };

/** 사유 코드만 돌려준다(값은 싣지 않음) */
export function checkFact(slot: string, value: unknown, origin: Origin): FactCheck {
  const def = lookupSlot(slot);
  if (def === undefined) return { ok: false, reason: 'unknown_slot' };
  const known = parseOrigin(origin);
  if (known !== origin || !def.allowedOrigins.includes(known)) {
    return { ok: false, reason: 'origin_not_allowed' };
  }
  if (!def.valueSchema.safeParse(value).success) return { ok: false, reason: 'bad_value' };
  if (known === 'external' && !def.externalShape?.safeParse(value).success) {
    return { ok: false, reason: 'bad_value' };
  }
  return { ok: true };
}

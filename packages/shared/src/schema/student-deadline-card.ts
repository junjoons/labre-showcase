import { z } from 'zod';

// 학생이 글로 알려 준 마감을 저장한 뒤 대화에 올리는 확인 카드 스키마와 card_ref 도우미(D-494).
// 날짜·과목·제목은 모두 DB에 저장된 행을 다시 읽은 값에서만 채운다(규칙 6).

export const STUDENT_DEADLINE_CARD_TITLE_MAX = 60;
export const STUDENT_DEADLINE_CARD_COURSE_MAX = 60;
const STUDENT_DEADLINE_CARD_REF_PREFIX = 'deadline_saved:';

const datetimeSchema = z.string().datetime({ offset: true });

/** 워커가 올리는 일정 등록 확인 카드(messages.card, card_ref = `deadline_saved:<item_id>`) */
export const studentDeadlineCardSchema = z.strictObject({
  type: z.literal('deadline_saved'),
  item_id: z.string().min(1),
  title: z.string().min(1).max(STUDENT_DEADLINE_CARD_TITLE_MAX),
  course: z.string().max(STUDENT_DEADLINE_CARD_COURSE_MAX).nullable(),
  due_at: datetimeSchema,
  time_unknown: z.boolean(),
});
export type StudentDeadlineCard = z.infer<typeof studentDeadlineCardSchema>;

export function studentDeadlineCardRef(itemId: string): string {
  return `${STUDENT_DEADLINE_CARD_REF_PREFIX}${itemId}`;
}

/** card_ref를 읽어 item_id를 돌려준다. 접두어가 다르거나 비어 있으면 null */
export function parseStudentDeadlineRef(ref: string | null | undefined): string | null {
  if (!ref || !ref.startsWith(STUDENT_DEADLINE_CARD_REF_PREFIX)) return null;
  const itemId = ref.slice(STUDENT_DEADLINE_CARD_REF_PREFIX.length);
  if (!itemId || /[\s:]/.test(itemId)) return null;
  return itemId;
}

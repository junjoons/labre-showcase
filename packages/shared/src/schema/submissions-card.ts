import { z } from 'zod';

// 제출 상태를 말하는 말풍선 행(messages.card.submissions)의 구조화 스키마와 읽기 도우미(D-495).
// 항목 값(id·제목·과목·마감·제출 여부·제출 시각)은 모두 저장된 user_items 행에서만 채운다(규칙 6).
// 기존 ModelTextCard 칸(model_text, shown, read, fetched_at, counts, offer)과 겹치지 않는 새 칸 이름 submissions를 쓴다.

export const SUBMISSIONS_CARD_MAX = 8;
export const SUBMISSIONS_CARD_TITLE_MAX = 60;

export const submissionDatetimeSchema = z.string().datetime({ offset: true });

export const submissionItemSchema = z
  .strictObject({
    item_id: z.string().min(1),
    title: z.string().min(1).max(SUBMISSIONS_CARD_TITLE_MAX),
    course: z.string().nullable(),
    due_at: submissionDatetimeSchema.nullable(),
    submitted: z.boolean(),
    submitted_at: submissionDatetimeSchema.nullable(),
  })
  .refine((item) => item.submitted || item.submitted_at === null, {
    message: 'submitted_at must be null when submitted is false',
    path: ['submitted_at'],
  });
export type SubmissionItem = z.infer<typeof submissionItemSchema>;

export const submissionsListSchema = z.array(submissionItemSchema).min(1).max(SUBMISSIONS_CARD_MAX);
export type SubmissionsList = z.infer<typeof submissionsListSchema>;

/** messages.card의 submissions 칸. 다른 ModelTextCard 칸과 함께 실리므로 나머지 칸은 그대로 둔다 */
export const submissionsCardSchema = z.object({
  submissions: submissionsListSchema,
});
export type SubmissionsCard = z.infer<typeof submissionsCardSchema>;

/** messages.card에서 유효한 submissions 목록을 읽는다. 없거나 스키마에 맞지 않으면 null */
export function parseSubmissions(card: unknown): SubmissionItem[] | null {
  if (!card || typeof card !== 'object' || Array.isArray(card)) return null;
  if (!Object.hasOwn(card, 'submissions')) return null;
  const parsed = submissionsListSchema.safeParse((card as { submissions?: unknown }).submissions);
  return parsed.success ? parsed.data : null;
}

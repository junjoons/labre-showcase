import { z } from 'zod';
import { HY_LOGIN_ORIGIN } from '../school-login';

// P41 대화 안 학교 계정 연결 카드·결과 스키마와 card_ref 도우미(docs/reviews/p41-chat-login-design.md 3절).
// v1은 고정 사이트 목록(hanyang)만 허용하고, origin은 school-login.ts의 HY_LOGIN_ORIGIN에서만 가져온다.

export const SCHOOL_LOGIN_SITES = {
  hanyang: { origin: HY_LOGIN_ORIGIN, label: '한양대 계정', loginName: 'HY-ON' },
} as const;

export const schoolLoginSiteSchema = z.enum(['hanyang']);
export type SchoolLoginSite = z.infer<typeof schoolLoginSiteSchema>;

const uuidSchema = z.string().uuid();
const datetimeSchema = z.string().datetime({ offset: true });

export const schoolLoginCardVariantSchema = z.enum(['connect', 'fix_item']);
export type SchoolLoginCardVariant = z.infer<typeof schoolLoginCardVariantSchema>;

/** 워커가 올리는 카드(messages.card, card_ref = `school_login:<card_id>`) */
export const schoolLoginCardSchema = z.strictObject({
  type: z.literal('school_login'),
  site: schoolLoginSiteSchema,
  card_id: uuidSchema,
  expires_at: datetimeSchema,
  variant: schoolLoginCardVariantSchema.default('connect'),
});
export type SchoolLoginCard = z.infer<typeof schoolLoginCardSchema>;

export const schoolLoginResultSchema = z.enum(['saved', 'cancelled']);
export type SchoolLoginResult = z.infer<typeof schoolLoginResultSchema>;

/** 앱이 올리는 결과(messages direction 'in', card_ref = `school_login_result:<card_id>`) */
export const schoolLoginResultCardSchema = z.strictObject({
  type: z.literal('school_login_result'),
  card_id: uuidSchema,
  result: schoolLoginResultSchema,
});
export type SchoolLoginResultCard = z.infer<typeof schoolLoginResultCardSchema>;

const SCHOOL_LOGIN_CARD_REF_PREFIX = 'school_login:';
const SCHOOL_LOGIN_RESULT_REF_PREFIX = 'school_login_result:';

export function schoolLoginCardRef(id: string): string {
  return `${SCHOOL_LOGIN_CARD_REF_PREFIX}${id}`;
}

export function schoolLoginResultRef(id: string): string {
  return `${SCHOOL_LOGIN_RESULT_REF_PREFIX}${id}`;
}

export type ParsedSchoolLoginRef = {
  kind: 'card' | 'result';
  cardId: string;
};

/** card_ref를 읽어 카드/결과 종류와 cardId(uuid)를 돌려준다. uuid가 아니거나 다른 접두어면 null */
export function parseSchoolLoginRef(ref: string | null | undefined): ParsedSchoolLoginRef | null {
  if (!ref) return null;
  let kind: 'card' | 'result';
  let cardId: string;
  if (ref.startsWith(SCHOOL_LOGIN_CARD_REF_PREFIX)) {
    kind = 'card';
    cardId = ref.slice(SCHOOL_LOGIN_CARD_REF_PREFIX.length);
  } else if (ref.startsWith(SCHOOL_LOGIN_RESULT_REF_PREFIX)) {
    kind = 'result';
    cardId = ref.slice(SCHOOL_LOGIN_RESULT_REF_PREFIX.length);
  } else {
    return null;
  }
  if (!uuidSchema.safeParse(cardId).success) return null;
  return { kind, cardId };
}

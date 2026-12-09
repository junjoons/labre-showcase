import { z } from 'zod';
import { ACCOUNT_SITES, isLoginOrigin, siteKeySchema, type AccountSiteKey } from '../account-sites';

// P41 대화 안 학교 계정 연결 카드·결과 스키마와 card_ref 도우미(docs/reviews/p41-chat-login-design.md 3절).
// 사이트는 account-sites.ts의 코드 목록(D-598)이고 origin은 거기서만 가져온다. 목록 밖 주소는 site 'custom'과 origin 칸으로만 온다.

type SchoolLoginSiteInfo = { origin: string; label: string; loginName?: string };

/** ACCOUNT_SITES의 { origin, label, loginName? } 사본(이 이름을 읽는 워커·앱 코드용) */
export const SCHOOL_LOGIN_SITES = Object.fromEntries(
  siteKeySchema.options.map((key) => {
    const site: SchoolLoginSiteInfo = ACCOUNT_SITES[key];
    return [
      key,
      {
        origin: site.origin,
        label: site.label,
        ...(site.loginName !== undefined ? { loginName: site.loginName } : {}),
      },
    ];
  }),
) as Readonly<Record<AccountSiteKey, Readonly<SchoolLoginSiteInfo>>>;

export const schoolLoginSiteSchema = siteKeySchema;
export type SchoolLoginSite = z.infer<typeof schoolLoginSiteSchema>;

/** 카드의 site 칸: 목록 사이트 또는 직접 넣은 주소(custom) */
export const schoolLoginCardSiteSchema = z.enum([...siteKeySchema.options, 'custom']);
export type SchoolLoginCardSite = z.infer<typeof schoolLoginCardSiteSchema>;

const uuidSchema = z.string().uuid();
const datetimeSchema = z.string().datetime({ offset: true });

/** fix_password: 저장된 계정의 비밀번호만 고치는 카드(D-598) */
export const schoolLoginCardVariantSchema = z.enum(['connect', 'fix_item', 'fix_password']);
export type SchoolLoginCardVariant = z.infer<typeof schoolLoginCardVariantSchema>;

/**
 * 워커가 올리는 카드(messages.card, card_ref = `school_login:<card_id>`).
 * origin은 site가 custom일 때만 있고 그때는 꼭 있다. by 'student'는 학생이 부른 카드, 없으면 Labre가 부른 카드다.
 */
export const schoolLoginCardSchema = z
  .strictObject({
    type: z.literal('school_login'),
    site: schoolLoginCardSiteSchema,
    origin: z
      .string()
      .refine(isLoginOrigin, {
        message: 'origin은 https origin(점 있는 호스트, IP·localhost 아님)이어야 한다',
      })
      .optional(),
    by: z.literal('student').optional(),
    card_id: uuidSchema,
    expires_at: datetimeSchema,
    variant: schoolLoginCardVariantSchema.default('connect'),
  })
  .superRefine((card, ctx) => {
    if (card.site === 'custom' && card.origin === undefined)
      ctx.addIssue({
        code: 'custom',
        path: ['origin'],
        message: 'custom 카드에는 origin이 있어야 한다',
      });
    if (card.site !== 'custom' && card.origin !== undefined)
      ctx.addIssue({
        code: 'custom',
        path: ['origin'],
        message: '목록 사이트 카드에는 origin을 두지 않는다',
      });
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

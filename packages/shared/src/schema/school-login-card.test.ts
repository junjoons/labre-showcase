import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ACCOUNT_SITES, siteKeySchema } from '../account-sites';
import { HY_LOGIN_ORIGIN } from '../school-login';
import {
  SCHOOL_LOGIN_SITES,
  parseSchoolLoginRef,
  schoolLoginCardRef,
  schoolLoginCardSchema,
  schoolLoginResultCardSchema,
  schoolLoginResultRef,
  schoolLoginSiteSchema,
} from './index';

const VALID_UUID = '11111111-1111-4111-8111-111111111111';
const EXPIRES_AT_UTC = '2026-12-04T00:00:00Z';
const EXPIRES_AT_KST = '2026-12-04T09:00:00+09:00';

describe('SCHOOL_LOGIN_SITES (P41)', () => {
  it('고정 사이트는 코드 목록(hanyang·naver·google)이고 hanyang origin은 HY_LOGIN_ORIGIN과 같다', () => {
    expect(Object.keys(SCHOOL_LOGIN_SITES)).toEqual(['hanyang', 'naver', 'google']);
    expect(schoolLoginSiteSchema.options).toEqual(['hanyang', 'naver', 'google']);
    expect(SCHOOL_LOGIN_SITES.hanyang).toEqual({
      origin: HY_LOGIN_ORIGIN,
      label: '한양대 계정',
      loginName: 'HY-ON',
    });
    expect(SCHOOL_LOGIN_SITES.hanyang.origin).toBe(HY_LOGIN_ORIGIN);
    expect(HY_LOGIN_ORIGIN).toBe('https://api.hanyang.ac.kr');
    expect(SCHOOL_LOGIN_SITES.hanyang.origin).toBe('https://api.hanyang.ac.kr');
  });
});

describe('schoolLoginCardSchema (P41)', () => {
  const baseCard = {
    type: 'school_login' as const,
    site: 'hanyang' as const,
    card_id: VALID_UUID,
    expires_at: EXPIRES_AT_UTC,
  };

  it('올바른 카드를 받고 variant 기본값은 connect다', () => {
    expect(schoolLoginCardSchema.parse(baseCard)).toEqual({
      ...baseCard,
      variant: 'connect',
    });
    expect(
      schoolLoginCardSchema.parse({
        ...baseCard,
        expires_at: EXPIRES_AT_KST,
        variant: 'fix_item',
      }),
    ).toEqual({
      ...baseCard,
      expires_at: EXPIRES_AT_KST,
      variant: 'fix_item',
    });
  });

  it('strict: 모르는 칸과 origin 칸을 거절한다', () => {
    expect(schoolLoginCardSchema.safeParse({ ...baseCard, origin: HY_LOGIN_ORIGIN }).success).toBe(
      false,
    );
    expect(
      schoolLoginCardSchema.safeParse({ ...baseCard, origin: 'https://evil.example' }).success,
    ).toBe(false);
    expect(schoolLoginCardSchema.safeParse({ ...baseCard, extra: 'x' }).success).toBe(false);
  });

  it('site가 hanyang 밖이면 거절한다(임의 주소 문자열 포함)', () => {
    for (const badSite of [
      'https://api.hanyang.ac.kr',
      'https://evil.example',
      'korea',
      'snu',
      '',
    ]) {
      expect(schoolLoginCardSchema.safeParse({ ...baseCard, site: badSite }).success, badSite).toBe(
        false,
      );
    }
  });

  it('card_id가 uuid 아니면 거절한다', () => {
    for (const badId of ['', '123', 'not-a-uuid', '11111111-1111-4111-8111-11111111111z']) {
      expect(schoolLoginCardSchema.safeParse({ ...baseCard, card_id: badId }).success, badId).toBe(
        false,
      );
    }
  });

  it('expires_at·variant·type이 틀리면 거절한다', () => {
    expect(schoolLoginCardSchema.safeParse({ ...baseCard, expires_at: '내일' }).success).toBe(
      false,
    );
    expect(
      schoolLoginCardSchema.safeParse({ ...baseCard, expires_at: '2026-12-04T00:00:00' }).success,
    ).toBe(false);
    expect(schoolLoginCardSchema.safeParse({ ...baseCard, variant: 'reset' }).success).toBe(false);
    expect(
      schoolLoginCardSchema.safeParse({ ...baseCard, type: 'school_login_result' }).success,
    ).toBe(false);
  });
});

describe('schoolLoginResultCardSchema (P41)', () => {
  const baseResult = {
    type: 'school_login_result' as const,
    card_id: VALID_UUID,
    result: 'saved' as const,
  };

  it('saved와 cancelled 열거값만 받는다', () => {
    expect(schoolLoginResultCardSchema.parse(baseResult)).toEqual(baseResult);
    expect(schoolLoginResultCardSchema.parse({ ...baseResult, result: 'cancelled' })).toEqual({
      ...baseResult,
      result: 'cancelled',
    });
    for (const badResult of ['done', 'dismissed', 'failed', '']) {
      expect(
        schoolLoginResultCardSchema.safeParse({ ...baseResult, result: badResult }).success,
        badResult,
      ).toBe(false);
    }
  });

  it('strict: 모르는 칸과 origin 칸을 거절한다', () => {
    expect(
      schoolLoginResultCardSchema.safeParse({ ...baseResult, origin: HY_LOGIN_ORIGIN }).success,
    ).toBe(false);
    expect(
      schoolLoginResultCardSchema.safeParse({ ...baseResult, password: 'secret' }).success,
    ).toBe(false);
    expect(schoolLoginResultCardSchema.safeParse({ ...baseResult, extra: true }).success).toBe(
      false,
    );
  });

  it('card_id가 uuid 아니거나 type이 다르면 거절한다', () => {
    expect(schoolLoginResultCardSchema.safeParse({ ...baseResult, card_id: 'bad' }).success).toBe(
      false,
    );
    expect(
      schoolLoginResultCardSchema.safeParse({ ...baseResult, type: 'school_login' }).success,
    ).toBe(false);
  });
});

describe('schoolLogin card_ref 도우미 (P41)', () => {
  it('카드·결과 표지를 만들고 왕복한다', () => {
    const cardRef = schoolLoginCardRef(VALID_UUID);
    expect(cardRef).toBe(`school_login:${VALID_UUID}`);
    expect(parseSchoolLoginRef(cardRef)).toEqual({ kind: 'card', cardId: VALID_UUID });

    const resultRef = schoolLoginResultRef(VALID_UUID);
    expect(resultRef).toBe(`school_login_result:${VALID_UUID}`);
    expect(parseSchoolLoginRef(resultRef)).toEqual({ kind: 'result', cardId: VALID_UUID });
  });

  it('uuid가 아니거나 다른 접두어면 null을 돌려준다', () => {
    for (const bad of [
      null,
      undefined,
      '',
      'secure_login',
      'school_login',
      'school_login:',
      'school_login:not-a-uuid',
      'school_login_result:',
      'school_login_result:123',
      `school_login:${VALID_UUID}:extra`,
      `school_login_result:${VALID_UUID}:extra`,
      `other:${VALID_UUID}`,
      VALID_UUID,
    ]) {
      expect(parseSchoolLoginRef(bad), String(bad)).toBeNull();
    }
  });
});

// D-598 이전의 schoolLoginCardSchema를 그대로 옮긴 것(옛 앱 202612080211이 쓰는 모양)
const legacySchema = z.strictObject({
  type: z.literal('school_login'),
  site: z.enum(['hanyang']),
  card_id: z.string().uuid(),
  expires_at: z.string().datetime({ offset: true }),
  variant: z.enum(['connect', 'fix_item']).default('connect'),
});

describe('SCHOOL_LOGIN_SITES는 ACCOUNT_SITES 사본 (D-598)', () => {
  it('모든 목록 사이트의 origin·label·loginName이 ACCOUNT_SITES와 같다', () => {
    for (const key of schoolLoginSiteSchema.options) {
      expect(SCHOOL_LOGIN_SITES[key].origin, key).toBe(ACCOUNT_SITES[key].origin);
      expect(SCHOOL_LOGIN_SITES[key].label, key).toBe(ACCOUNT_SITES[key].label);
      expect(SCHOOL_LOGIN_SITES[key].loginName, key).toBe(
        (ACCOUNT_SITES[key] as { loginName?: string }).loginName,
      );
    }
    expect(schoolLoginSiteSchema.options).toEqual(siteKeySchema.options);
  });
});

describe('schoolLoginCardSchema 덧붙이기 (D-598)', () => {
  const oldCard = {
    type: 'school_login' as const,
    site: 'hanyang' as const,
    card_id: VALID_UUID,
    expires_at: EXPIRES_AT_UTC,
  };

  it('옛 모양 한양대 카드는 새·옛 스키마 모두 통과하고 결과가 같다', () => {
    for (const card of [
      oldCard,
      { ...oldCard, variant: 'connect' },
      { ...oldCard, variant: 'fix_item', expires_at: EXPIRES_AT_KST },
    ]) {
      const fresh = schoolLoginCardSchema.parse(card);
      const legacy = legacySchema.parse(card);
      expect(fresh).toEqual(legacy);
      expect(Object.keys(fresh).sort()).toEqual(Object.keys(legacy).sort());
    }
  });

  it('새 모양 카드는 새 스키마만 통과하고 옛 스키마는 실패한다', () => {
    const newShapes = [
      { ...oldCard, site: 'naver' },
      { ...oldCard, site: 'google', variant: 'fix_item' },
      { ...oldCard, site: 'custom', origin: 'https://login.example.ac.kr' },
      { ...oldCard, by: 'student' },
      { ...oldCard, site: 'naver', by: 'student' },
      { ...oldCard, variant: 'fix_password' },
      {
        ...oldCard,
        site: 'custom',
        origin: 'https://example.com:8443',
        by: 'student',
        variant: 'fix_password',
      },
    ];
    for (const card of newShapes) {
      const label = JSON.stringify(card);
      expect(schoolLoginCardSchema.safeParse(card).success, label).toBe(true);
      expect(legacySchema.safeParse(card).success, label).toBe(false);
    }
    expect(
      schoolLoginCardSchema.parse({
        ...oldCard,
        site: 'custom',
        origin: 'https://example.com',
        by: 'student',
      }),
    ).toEqual({
      ...oldCard,
      site: 'custom',
      origin: 'https://example.com',
      by: 'student',
      variant: 'connect',
    });
  });

  it('custom 카드는 origin이 꼭 있어야 하고 위조·모양 틀린 주소를 거부한다', () => {
    const custom = { ...oldCard, site: 'custom' as const };
    expect(schoolLoginCardSchema.safeParse(custom).success).toBe(false);
    for (const bad of [
      'http://example.com',
      'https://example.com/login',
      'https://example.com/',
      'https://example.com?next=1',
      'https://user@example.com',
      'https://example.com@evil.example',
      'https://127.0.0.1',
      'https://<가림:ip>:8443',
      'https://0x7f.1',
      'https://localhost',
      'https://intranet',
      'https://Example.com',
      'https://example.com:443',
      'https://example.com.',
      'https://[::1]',
      '',
    ]) {
      expect(schoolLoginCardSchema.safeParse({ ...custom, origin: bad }).success, bad).toBe(false);
    }
    expect(schoolLoginCardSchema.safeParse({ ...custom, origin: 42 }).success).toBe(false);
  });

  it('목록 사이트 카드에 origin이 있으면 거부한다(자기 origin이라도)', () => {
    for (const site of schoolLoginSiteSchema.options) {
      for (const origin of [SCHOOL_LOGIN_SITES[site].origin, 'https://evil.example']) {
        expect(
          schoolLoginCardSchema.safeParse({ ...oldCard, site, origin }).success,
          `${site} ${origin}`,
        ).toBe(false);
      }
    }
  });

  it("by는 'student'만, variant는 열거값만 받는다", () => {
    for (const by of ['labre', 'model', 'Student', '', null]) {
      expect(schoolLoginCardSchema.safeParse({ ...oldCard, by }).success, String(by)).toBe(false);
    }
    expect(schoolLoginCardSchema.safeParse({ ...oldCard, variant: 'fix' }).success).toBe(false);
    expect(schoolLoginCardSchema.safeParse({ ...oldCard, site: 'everytime' }).success).toBe(false);
    expect(
      schoolLoginCardSchema.safeParse({ ...oldCard, site: 'https://nid.naver.com' }).success,
    ).toBe(false);
  });

  it('결과 카드 스키마는 바뀌지 않았다(site·origin·by 칸 없음)', () => {
    const base = { type: 'school_login_result', card_id: VALID_UUID, result: 'saved' };
    expect(schoolLoginResultCardSchema.safeParse(base).success).toBe(true);
    for (const extra of [
      { site: 'naver' },
      { origin: 'https://nid.naver.com' },
      { by: 'student' },
    ]) {
      expect(schoolLoginResultCardSchema.safeParse({ ...base, ...extra }).success).toBe(false);
    }
  });
});

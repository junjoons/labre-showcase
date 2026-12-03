import { describe, expect, it } from 'vitest';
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
  it('고정 사이트는 hanyang 하나이고 origin은 HY_LOGIN_ORIGIN과 같다', () => {
    expect(Object.keys(SCHOOL_LOGIN_SITES)).toEqual(['hanyang']);
    expect(schoolLoginSiteSchema.options).toEqual(['hanyang']);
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

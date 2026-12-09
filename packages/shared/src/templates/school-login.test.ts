import { describe, expect, it } from 'vitest';
import { ACCOUNT_SITES } from '../account-sites';
import { schoolLoginSiteSchema } from '../schema/school-login-card';
import {
  SCHOOL_LOGIN_CARD_BODY,
  SCHOOL_LOGIN_RESULT_BODY,
  SCHOOL_LOGIN_SAVED_BODY,
  schoolLoginCardBody,
  schoolLoginResultBody,
} from './index';

describe('학교 계정 연결 카드·결과 템플릿 (P41)', () => {
  it('카드 행 body 고정 글을 돌려준다', () => {
    expect(Object.keys(SCHOOL_LOGIN_CARD_BODY)).toEqual(['hanyang', 'naver', 'google', 'custom']);
    expect(SCHOOL_LOGIN_CARD_BODY.hanyang).toBe('한양대 계정 연결 카드');
    expect(schoolLoginCardBody('hanyang')).toBe('한양대 계정 연결 카드');
    expect(schoolLoginCardBody()).toBe('한양대 계정 연결 카드');
  });

  it('결과 행 body 고정 글을 돌려준다', () => {
    expect(Object.keys(SCHOOL_LOGIN_RESULT_BODY)).toEqual(['saved', 'cancelled']);
    expect(SCHOOL_LOGIN_RESULT_BODY.saved).toBe('한양대 계정을 연결했어요.');
    expect(SCHOOL_LOGIN_RESULT_BODY.cancelled).toBe('나중에 연결할게요.');
    expect(schoolLoginResultBody('saved')).toBe('한양대 계정을 연결했어요.');
    expect(schoolLoginResultBody('cancelled')).toBe('나중에 연결할게요.');
  });
});

describe('사이트별 카드·결과 고정 글 (D-598)', () => {
  it('카드 행 body: 목록 사이트는 <label> 연결 카드, custom은 계정 연결 카드', () => {
    expect(schoolLoginCardBody('hanyang')).toBe('한양대 계정 연결 카드');
    expect(schoolLoginCardBody('naver')).toBe('네이버 연결 카드');
    expect(schoolLoginCardBody('google')).toBe('구글 연결 카드');
    expect(schoolLoginCardBody('custom')).toBe('계정 연결 카드');
    for (const site of schoolLoginSiteSchema.options) {
      expect(schoolLoginCardBody(site)).toBe(`${ACCOUNT_SITES[site].label} 연결 카드`);
    }
  });

  it('결과 행 body: 모든 사이트·결과 조합', () => {
    const saved = {
      hanyang: '한양대 계정을 연결했어요.',
      naver: '네이버를 연결했어요.',
      google: '구글을 연결했어요.',
      custom: '계정을 연결했어요.',
    } as const;
    expect(SCHOOL_LOGIN_SAVED_BODY).toEqual(saved);
    for (const site of ['hanyang', 'naver', 'google', 'custom'] as const) {
      expect(schoolLoginResultBody('saved', site), site).toBe(saved[site]);
      expect(schoolLoginResultBody('cancelled', site), site).toBe('나중에 연결할게요.');
    }
  });

  it('옛 호출 모양(인자 없음·결과만)은 한양대 글 그대로다', () => {
    expect(schoolLoginCardBody()).toBe('한양대 계정 연결 카드');
    expect(schoolLoginResultBody('saved')).toBe('한양대 계정을 연결했어요.');
    expect(schoolLoginResultBody('cancelled')).toBe('나중에 연결할게요.');
    expect(SCHOOL_LOGIN_RESULT_BODY.saved).toBe(SCHOOL_LOGIN_SAVED_BODY.hanyang);
  });

  it('글에 origin·도메인·주소 모양이 들어가지 않는다', () => {
    const texts = [
      ...Object.values(SCHOOL_LOGIN_CARD_BODY),
      ...Object.values(SCHOOL_LOGIN_SAVED_BODY),
      ...Object.values(SCHOOL_LOGIN_RESULT_BODY),
    ];
    for (const t of texts) {
      expect(t, t).not.toMatch(/https?:|\/\/|\.[a-z]{2,}|www/i);
      for (const site of Object.values(ACCOUNT_SITES)) {
        expect(t.includes(site.origin), t).toBe(false);
        expect(t.includes(site.domain), t).toBe(false);
      }
    }
  });
});

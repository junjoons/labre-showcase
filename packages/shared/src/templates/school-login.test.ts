import { describe, expect, it } from 'vitest';
import {
  SCHOOL_LOGIN_CARD_BODY,
  SCHOOL_LOGIN_RESULT_BODY,
  schoolLoginCardBody,
  schoolLoginResultBody,
} from './index';

describe('학교 계정 연결 카드·결과 템플릿 (P41)', () => {
  it('카드 행 body 고정 글을 돌려준다', () => {
    expect(Object.keys(SCHOOL_LOGIN_CARD_BODY)).toEqual(['hanyang']);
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

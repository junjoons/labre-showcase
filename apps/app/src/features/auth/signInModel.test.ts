import { describe, expect, it } from 'vitest';
import { AuthRequestError } from './gotrue';
import { signInErrorText } from './signInModel';

describe('로그인 오류 문구', () => {
  it('사용자가 취소하면 문구가 없다', () => {
    expect(signInErrorText({ code: 'ERR_REQUEST_CANCELED' })).toBeNull();
  });

  it('네트워크·서버 문제는 다시 시도 안내', () => {
    expect(signInErrorText(new AuthRequestError('unavailable', 'x'))).toContain('연결');
  });

  it('그 밖의 실패는 일반 문구이고 원래 메시지를 보여 주지 않는다', () => {
    const text = signInErrorText(new Error('fake-access-token-AAAA'));
    expect(text).toBe('로그인하지 못했어요. 다시 시도해 주세요.');
    expect(signInErrorText(new AuthRequestError('rejected', 'token 400'))).toBe(text);
    expect(signInErrorText(undefined)).toBe(text);
  });
});

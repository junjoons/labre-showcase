import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ACCOUNT_SITES } from '../../../../../packages/shared/src/account-sites';
import { loginInputMessage } from '../vault/loginInput';
import {
  ADDRESS_FINE_NOTE,
  ADDRESS_LISTED_NOTE,
  ADDRESS_METRICS,
  ADDRESS_TRIMMED_NOTE,
  addressOriginLine,
  addressViewState,
  BTN_OPEN_LISTED,
} from './addressScreenModel';

const read = (file: string) => readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8');

describe('addressViewState: D-607 originFromPastedLink 결과를 화면 상태로 변환', () => {
  it('빈 글·공백만 있으면 empty', () => {
    expect(addressViewState('')).toEqual({ kind: 'empty' });
    expect(addressViewState('   \t\n  ')).toEqual({ kind: 'empty' });
  });

  it('정상 링크(경로·쿼리 있음): origin·displayDomain을 뽑고 trimmed=true', () => {
    expect(addressViewState('https://www.dbpia.co.kr/member/login?ret=%2Fpd')).toEqual({
      kind: 'preview',
      origin: 'https://www.dbpia.co.kr',
      displayDomain: 'dbpia.co.kr',
      trimmed: true,
    });
    expect(addressViewState('https://portal.example.kr/auth#step1')).toEqual({
      kind: 'preview',
      origin: 'https://portal.example.kr',
      displayDomain: 'portal.example.kr',
      trimmed: true,
    });
  });

  it('경로 없는 링크(끝 / 하나 포함): trimmed=false', () => {
    expect(addressViewState('https://dbpia.co.kr')).toEqual({
      kind: 'preview',
      origin: 'https://dbpia.co.kr',
      displayDomain: 'dbpia.co.kr',
      trimmed: false,
    });
    expect(addressViewState('https://www.dbpia.co.kr/')).toEqual({
      kind: 'preview',
      origin: 'https://www.dbpia.co.kr',
      displayDomain: 'dbpia.co.kr',
      trimmed: false,
    });
    expect(addressViewState('dbpia.co.kr')).toEqual({
      kind: 'preview',
      origin: 'https://dbpia.co.kr',
      displayDomain: 'dbpia.co.kr',
      trimmed: false,
    });
  });

  it('목록 사이트 origin이면 listedSite를 함께 돌려준다', () => {
    expect(addressViewState('https://nid.naver.com/path')).toEqual({
      kind: 'preview',
      origin: ACCOUNT_SITES.naver.origin,
      displayDomain: 'nid.naver.com',
      trimmed: true,
      listedSite: 'naver',
    });
    expect(addressViewState(ACCOUNT_SITES.google.origin)).toEqual({
      kind: 'preview',
      origin: ACCOUNT_SITES.google.origin,
      displayDomain: 'accounts.google.com',
      trimmed: false,
      listedSite: 'google',
    });
    expect(addressViewState(`${ACCOUNT_SITES.hanyang.origin}/login`)).toEqual({
      kind: 'preview',
      origin: ACCOUNT_SITES.hanyang.origin,
      displayDomain: 'api.hanyang.ac.kr',
      trimmed: true,
      listedSite: 'hanyang',
    });
  });

  it('http 링크는 error이고 D-607의 http 안내 문구를 그대로 돌려준다', () => {
    const res = addressViewState('http://example.com');
    expect(res).toEqual({
      kind: 'error',
      message: loginInputMessage('link_http'),
    });
    if (res.kind === 'error') {
      expect(res.message).toContain('http');
    }
    expect(addressViewState('HTTP://www.dbpia.co.kr/login')).toEqual({
      kind: 'error',
      message: loginInputMessage('link_http'),
    });
  });

  it('사용자정보(@) 속임수 링크는 error', () => {
    expect(addressViewState('https://<가림:이메일>/login')).toEqual({
      kind: 'error',
      message: loginInputMessage('link_invalid'),
    });
    expect(addressViewState('https://user:pass@example.com')).toEqual({
      kind: 'error',
      message: loginInputMessage('link_invalid'),
    });
  });

  it('넣을 수 없는 주소(localhost·IP·사설 접미사)는 host_not_allowed error', () => {
    for (const bad of ['https://localhost/login', 'https://127.0.0.1/login', 'https://a.local']) {
      expect(addressViewState(bad)).toEqual({
        kind: 'error',
        message: loginInputMessage('host_not_allowed'),
      });
    }
  });

  it('아주 긴 글에서도 느려지지 않는다', () => {
    const longValid = `https://www.dbpia.co.kr/${'a'.repeat(50_000)}?q=${'b'.repeat(50_000)}`;
    const longInvalid = `https://${'a'.repeat(100_000)}`;
    const t0 = performance.now();
    const okRes = addressViewState(longValid);
    const badRes = addressViewState(longInvalid);
    const elapsedMs = performance.now() - t0;

    expect(okRes).toEqual({
      kind: 'preview',
      origin: 'https://www.dbpia.co.kr',
      displayDomain: 'dbpia.co.kr',
      trimmed: true,
    });
    expect(badRes).toEqual({
      kind: 'error',
      message: loginInputMessage('link_invalid'),
    });
    expect(elapsedMs).toBeLessThan(100);
  });
});

describe('주소 화면 문구·수치 도우미', () => {
  it('origin 안내 줄은 도메인이 아니라 origin 전체를 그대로 쓴다', () => {
    expect(addressOriginLine('https://www.dbpia.co.kr')).toBe(
      'https://www.dbpia.co.kr 에서만 써요',
    );
    expect(ADDRESS_TRIMMED_NOTE).toBe('뒤쪽 경로는 떼어 냈어요');
    expect(ADDRESS_LISTED_NOTE).toBe('목록에 있는 사이트예요');
    expect(BTN_OPEN_LISTED).toBe('목록에서 열기');
    expect(ADDRESS_FINE_NOTE).toBe(
      'http로 시작하는 주소는 넣을 수 없어요. 이름은 연결한 뒤 상세에서 바꿀 수 있어요.',
    );
  });

  it('시안 C6 수치 상수가 기준과 같다', () => {
    expect(ADDRESS_METRICS).toMatchObject({
      labelTop: 18,
      previewRadius: 16,
      previewPadY: 12,
      previewPadX: 14,
      fieldsTop: 18,
      buttonTop: 14,
    });
  });
});

describe('addressScreenModel·화면 구조·보안 경계', () => {
  it('addressScreenModel은 주소를 직접 판정하지 않고 D-607 함수만 부른다', () => {
    const src = read('./addressScreenModel.ts');
    expect(src).toContain("from '../vault/loginInput'");
    expect(src).toContain('originFromPastedLink');
    expect(src).toContain('loginInputMessage');
    expect(src).not.toContain('new URL');
    expect(src).not.toContain('isLoginOrigin');
    expect(src).not.toContain('isVaultOrigin');
  });

  it('AccountAddressScreen은 AddressField·LoginFields를 감싸기만 하고 값을 꺼내지 않는다', () => {
    const src = read('./AccountAddressScreen.tsx');
    expect(src).toContain("from '../vault/AddressField'");
    expect(src).toContain("from '../vault/LoginFields'");
    expect(src).toContain('<AddressField onTextChange={onAddressText} />');
    expect(src).toContain('takeRef={form.takeRef}');
    expect(src).toContain('onValidChange={form.onValidChange}');
    expect(src).toContain('keyboardShouldPersistTaps="handled"');
    expect(src).toContain('accessibilityRole="header"');
    expect(src).toContain('accessibilityRole="alert"');
    expect(src).not.toMatch(/takeRef\.current\s*\(/);
    expect(src).not.toContain('vaultService');
  });

  it('AccountSitesScreen은 Glass·AccountRow·SiteIcon·PICKER_CATEGORIES·KeyboardAvoidingView를 쓰고 vault를 부르지 않는다', () => {
    const src = read('./AccountSitesScreen.tsx');
    expect(src).toContain("from '../../components/glass'");
    expect(src).toContain('<Glass');
    expect(src).toContain('<AccountRow');
    expect(src).toContain('<SiteIcon');
    expect(src).toContain('PICKER_CATEGORIES');
    expect(src).toContain('KeyboardAvoidingView');
    expect(src).not.toMatch(/features\/vault|\.\.\/vault/);
    expect(src).not.toContain('vaultService');
  });

  it('새 파일에 헥스 색·억제 주석·금지 낱말이 없다', () => {
    const banned = ['위임', '매번 Face ID', '자동 사용', '금고', 'eslint-disable', '@ts-ignore'];
    for (const file of [
      './addressScreenModel.ts',
      './AccountAddressScreen.tsx',
      './AccountSitesScreen.tsx',
    ]) {
      const src = read(file);
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      for (const word of banned) expect(src).not.toContain(word);
    }
  });
});

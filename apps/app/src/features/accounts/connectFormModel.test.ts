import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BTN_CONNECT, BTN_CONNECTING } from './accountsCopy';
import {
  BTN_FIND_ACCOUNT,
  CONNECT_HINT_INCOMPLETE,
  CONNECT_HINT_RETRY,
  connectFormState,
  FIND_ACCOUNT_A11Y_LABEL,
  resolveSiteFindUrl,
  safeFindUrl,
  siteUsernamePlaceholder,
} from './connectFormModel';

const read = (file: string) => readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8');

describe('connectFormState: valid·saving·error 모든 조합', () => {
  const ERR = '아이디 또는 비밀번호가 맞지 않아요';

  it('valid=false, saving=false, error=null -> 비활성 연결하기 + 입력 안내 힌트', () => {
    expect(connectFormState({ valid: false, saving: false, error: null })).toEqual({
      button: {
        label: BTN_CONNECT,
        disabled: true,
        busy: false,
        accessibilityLabel: BTN_CONNECT,
        accessibilityHint: CONNECT_HINT_INCOMPLETE,
      },
      errorText: null,
    });
  });

  it('valid=false, saving=false, error 있음 -> 비활성 연결하기 + 오류 문구 그대로', () => {
    expect(connectFormState({ valid: false, saving: false, error: ERR })).toEqual({
      button: {
        label: BTN_CONNECT,
        disabled: true,
        busy: false,
        accessibilityLabel: BTN_CONNECT,
        accessibilityHint: CONNECT_HINT_INCOMPLETE,
      },
      errorText: ERR,
    });
  });

  it('valid=false, saving=true, error=null -> 넣는 중… + busy·disabled', () => {
    expect(connectFormState({ valid: false, saving: true, error: null })).toEqual({
      button: {
        label: BTN_CONNECTING,
        disabled: true,
        busy: true,
        accessibilityLabel: BTN_CONNECTING,
      },
      errorText: null,
    });
  });

  it('valid=false, saving=true, error 있음 -> 넣는 중… + busy·disabled + 오류 유지', () => {
    expect(connectFormState({ valid: false, saving: true, error: ERR })).toEqual({
      button: {
        label: BTN_CONNECTING,
        disabled: true,
        busy: true,
        accessibilityLabel: BTN_CONNECTING,
      },
      errorText: ERR,
    });
  });

  it('valid=true, saving=false, error=null -> 활성 연결하기', () => {
    expect(connectFormState({ valid: true, saving: false, error: null })).toEqual({
      button: {
        label: BTN_CONNECT,
        disabled: false,
        busy: false,
        accessibilityLabel: BTN_CONNECT,
        accessibilityHint: undefined,
      },
      errorText: null,
    });
  });

  it('valid=true, saving=false, error 있음 -> 활성 연결하기 + 재시도 힌트 + 오류 그대로', () => {
    expect(connectFormState({ valid: true, saving: false, error: ERR })).toEqual({
      button: {
        label: BTN_CONNECT,
        disabled: false,
        busy: false,
        accessibilityLabel: BTN_CONNECT,
        accessibilityHint: CONNECT_HINT_RETRY,
      },
      errorText: ERR,
    });
  });

  it('valid=true, saving=true, error=null -> 넣는 중… + busy·disabled', () => {
    expect(connectFormState({ valid: true, saving: true, error: null })).toEqual({
      button: {
        label: BTN_CONNECTING,
        disabled: true,
        busy: true,
        accessibilityLabel: BTN_CONNECTING,
      },
      errorText: null,
    });
  });

  it('valid=true, saving=true, error 있음 -> 넣는 중… + busy·disabled + 오류 유지', () => {
    expect(connectFormState({ valid: true, saving: true, error: ERR })).toEqual({
      button: {
        label: BTN_CONNECTING,
        disabled: true,
        busy: true,
        accessibilityLabel: BTN_CONNECTING,
      },
      errorText: ERR,
    });
  });

  it('빈 문자열·공백 오류·undefined는 오류 없음(null)으로 처리한다', () => {
    expect(connectFormState({ valid: true, saving: false }).errorText).toBeNull();
    expect(connectFormState({ valid: true, saving: false, error: '' }).errorText).toBeNull();
    expect(connectFormState({ valid: true, saving: false, error: '   ' }).errorText).toBeNull();
  });
});

describe('safeFindUrl과 사이트 폼 기본값', () => {
  it('https 주소만 허용하고 http·javascript·공백·잘못된 주소는 거부한다', () => {
    expect(safeFindUrl('https://portal.hanyang.ac.kr/find')).toBe(
      'https://portal.hanyang.ac.kr/find',
    );
    expect(safeFindUrl('  https://nid.naver.com/user2/help/idInquiry  ')).toBe(
      'https://nid.naver.com/user2/help/idInquiry',
    );
    expect(safeFindUrl('http://portal.hanyang.ac.kr/find')).toBeNull();
    expect(safeFindUrl('javascript:alert(1)')).toBeNull();
    expect(safeFindUrl('mailto:<가림:이메일>')).toBeNull();
    expect(safeFindUrl('https://portal.hanyang.ac.kr/find me')).toBeNull();
    expect(safeFindUrl('')).toBeNull();
    expect(safeFindUrl(undefined)).toBeNull();
    expect(safeFindUrl(null)).toBeNull();
  });

  it('resolveSiteFindUrl: 목록 사이트에 findUrl가 없으면 null, 넘기면 https만 채택', () => {
    expect(resolveSiteFindUrl('hanyang')).toBeNull();
    expect(resolveSiteFindUrl('naver')).toBeNull();
    expect(resolveSiteFindUrl('hanyang', 'https://portal.hanyang.ac.kr/find')).toBe(
      'https://portal.hanyang.ac.kr/find',
    );
    expect(resolveSiteFindUrl('hanyang', 'http://portal.hanyang.ac.kr/find')).toBeNull();
  });

  it('siteUsernamePlaceholder와 찾기 단추 문구', () => {
    expect(siteUsernamePlaceholder('hanyang')).toBe('HY-ON 아이디');
    expect(siteUsernamePlaceholder('naver')).toBe('아이디');
    expect(siteUsernamePlaceholder('google')).toBe('아이디');
    expect(BTN_FIND_ACCOUNT).toBe('아이디·비밀번호 찾기 ↗');
    expect(FIND_ACCOUNT_A11Y_LABEL).toContain('아이디·비밀번호 찾기');
  });
});

describe('ConnectForm·AccountsListScreen 구조와 보안 경계', () => {
  it('ConnectForm은 LoginFields를 쓰되 takeRef 안의 값을 절대 부르지 않는다', () => {
    const src = read('./ConnectForm.tsx');
    expect(src).toContain("from '../vault/LoginFields'");
    expect(src).toContain('onValidChange={onValidChange}');
    expect(src).toContain('takeRef={takeRef}');
    expect(src).toContain('accessibilityRole="alert"');
    expect(src).not.toMatch(/takeRef\.current\s*\(/);
    expect(src).not.toContain('vaultService');
  });

  it('AccountsListScreen은 키보드·접근성·보안 경계 규칙을 지킨다', () => {
    const src = read('./AccountsListScreen.tsx');
    expect(src).toContain('keyboardShouldPersistTaps="handled"');
    expect(src).toContain('keyboardDismissMode="interactive"');
    expect(src).toContain('accessibilityRole="header"');
    expect(src).toContain('onBack ? <ScreenHeader onPress={onBack} /> : null');
    expect(src).not.toMatch(/features\/vault|\.\.\/vault/);
    expect(src).not.toMatch(/takeRef\.current\s*\(/);
  });

  it('새 파일에 헥스 색과 금지 낱말이 없다', () => {
    const banned = ['위임', '매번 Face ID', '자동 사용', '금고'];
    for (const file of ['./connectFormModel.ts', './ConnectForm.tsx', './AccountsListScreen.tsx']) {
      const src = read(file);
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      for (const word of banned) expect(src).not.toContain(word);
    }
  });
});

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { detailView } from './accountDetailModel';
import type { AccountItemInput } from './accountStatus';
import { BTN_CONNECT, BTN_CONNECTING } from './accountsCopy';
import {
  autoLoginRowMode,
  BTN_FORGOT_PASSWORD,
  BTN_SAVE_AND_REENABLE,
  connectSecurityNote,
  DETAIL_METRICS,
  detailConnectButtonState,
  formatExampleSay,
  heroPaddingTop,
  PASSWORD_HINT_INCOMPLETE,
  PASSWORD_HINT_RETRY,
  passwordFixButtonState,
  resolveDetailSiteKey,
  resolveForgotUrl,
  sectionsFor,
  SECURITY_NOTE_BASE,
  statusLineTone,
} from './detailScreenModel';

const NOW = Date.parse('2026-12-08T05:30:00Z'); // 서울 2026-12-08 14:30
const FUTURE = '2027-01-07T05:30:00Z';
const HY = 'https://api.hanyang.ac.kr';
const NAVER = 'https://nid.naver.com';
const GOOGLE = 'https://accounts.google.com';
const DBPIA = 'https://dbpia.co.kr';

const read = (file: string) => readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8');

function item(over: Partial<AccountItemInput> = {}): AccountItemInput {
  return {
    id: 'qa-item',
    label: '가짜',
    origins: [HY],
    policy: 'auto',
    generation: 1,
    grantExpiresAt: FUTURE,
    locked: false,
    ...over,
  };
}

describe('sectionsFor: 6가지 모드별 그려질 구역 목록', () => {
  it('연결됨 ok(학교): hero·tasks·status·login·secureNote·auto·examples·delete·origin 전부', () => {
    const view = detailView({
      item: item(),
      siteKey: 'hanyang',
      hint: 'ja••••24',
      lastUsedAt: '2026-12-08T00:12:00Z',
      nowMs: NOW,
    });
    expect(sectionsFor(view)).toEqual([
      'hero',
      'tasks',
      'status',
      'login',
      'secureNote',
      'auto',
      'examples',
      'delete',
      'origin',
    ]);
    expect(autoLoginRowMode(view)).toBe('on');
    expect(statusLineTone(view)).toBe('accent');
  });

  it('연결됨 each(매번 확인): 구역은 연결됨과 같고 자동 로그인은 off·연결 줄은 secondary', () => {
    const view = detailView({
      item: item({ origins: [NAVER], policy: 'ask', grantExpiresAt: undefined }),
      siteKey: 'naver',
      hint: 'ja••••24',
      nowMs: NOW,
    });
    expect(sectionsFor(view)).toEqual([
      'hero',
      'tasks',
      'status',
      'login',
      'secureNote',
      'auto',
      'examples',
      'delete',
      'origin',
    ]);
    expect(autoLoginRowMode(view)).toBe('off');
    expect(statusLineTone(view)).toBe('secondary');
  });

  it('연결됨 check(허락 끝남): 구역은 같고 자동 로그인은 reenable·연결 줄은 check', () => {
    const view = detailView({
      item: item({ origins: [GOOGLE], grantExpiresAt: undefined }),
      siteKey: 'google',
      hint: 'ja••••24',
      nowMs: NOW,
    });
    expect(sectionsFor(view)).toEqual([
      'hero',
      'tasks',
      'status',
      'login',
      'secureNote',
      'auto',
      'examples',
      'delete',
      'origin',
    ]);
    expect(autoLoginRowMode(view)).toBe('reenable');
    expect(statusLineTone(view)).toBe('check');
  });

  it('연결됨 password(잠김): tasks·status·auto를 빼고 passwordBand·passwordForm을 맨 위에 둔다', () => {
    const view = detailView({
      item: item({ origins: [NAVER], locked: true }),
      siteKey: 'naver',
      hint: 'ja••••24',
      nowMs: NOW,
    });
    expect(sectionsFor(view)).toEqual([
      'hero',
      'passwordBand',
      'passwordForm',
      'login',
      'secureNote',
      'examples',
      'delete',
      'origin',
    ]);
    expect(autoLoginRowMode(view)).toBe('hidden');
    expect(statusLineTone(view)).toBeNull();
  });

  it('직접 넣은 주소(연결됨): tasks·examples를 빼고 origin 줄은 그린다', () => {
    const view = detailView({
      item: item({ origins: [DBPIA], label: 'dbpia.co.kr' }),
      siteKey: null,
      hint: 'stud••26',
      nowMs: NOW,
    });
    expect(sectionsFor(view)).toEqual([
      'hero',
      'status',
      'login',
      'secureNote',
      'auto',
      'delete',
      'origin',
    ]);
    expect(autoLoginRowMode(view)).toBe('on');
    expect(statusLineTone(view)).toBe('accent');
  });

  it('직접 넣은 주소(비밀번호 확인): tasks·examples·status·auto 모두 뺀다', () => {
    const view = detailView({
      item: item({ origins: [DBPIA], label: 'dbpia.co.kr', locked: true }),
      siteKey: null,
      nowMs: NOW,
    });
    expect(sectionsFor(view)).toEqual([
      'hero',
      'passwordBand',
      'passwordForm',
      'login',
      'secureNote',
      'delete',
      'origin',
    ]);
    expect(autoLoginRowMode(view)).toBe('hidden');
  });

  it('연결 전 모드(목록 사이트): hero·tasks·connectForm·secureNote·examples만 그린다', () => {
    const view = detailView({ item: null, siteKey: 'naver', nowMs: NOW });
    expect(sectionsFor(view)).toEqual(['hero', 'tasks', 'connectForm', 'secureNote', 'examples']);
    expect(autoLoginRowMode(view)).toBe('hidden');
    expect(statusLineTone(view)).toBeNull();
  });

  it('연결 전 모드(직접 넣은 주소): tasks·examples 없이 hero·connectForm·secureNote만 그린다', () => {
    const view = detailView({
      item: null,
      siteKey: null,
      customOrigin: DBPIA,
      nowMs: NOW,
    });
    expect(sectionsFor(view)).toEqual(['hero', 'connectForm', 'secureNote']);
    expect(autoLoginRowMode(view)).toBe('hidden');
  });
});

describe('단추 활성 조건: 비밀번호 확인 모드와 연결 전 모드', () => {
  const ERR = '비밀번호를 다시 확인해 주세요';

  it('passwordFixButtonState: valid=false이면 비활성 + 입력 안내 힌트', () => {
    expect(passwordFixButtonState({ valid: false, saving: false, error: null })).toEqual({
      button: {
        label: BTN_SAVE_AND_REENABLE,
        disabled: true,
        busy: false,
        accessibilityLabel: BTN_SAVE_AND_REENABLE,
        accessibilityHint: PASSWORD_HINT_INCOMPLETE,
      },
      errorText: null,
    });
  });

  it('passwordFixButtonState: valid=true, saving=false이면 활성', () => {
    expect(passwordFixButtonState({ valid: true, saving: false, error: null })).toEqual({
      button: {
        label: BTN_SAVE_AND_REENABLE,
        disabled: false,
        busy: false,
        accessibilityLabel: BTN_SAVE_AND_REENABLE,
        accessibilityHint: undefined,
      },
      errorText: null,
    });
  });

  it('passwordFixButtonState: 오류 + valid=true이면 활성 + 재시도 힌트 + 오류 문구 유지', () => {
    expect(passwordFixButtonState({ valid: true, saving: false, error: ERR })).toEqual({
      button: {
        label: BTN_SAVE_AND_REENABLE,
        disabled: false,
        busy: false,
        accessibilityLabel: BTN_SAVE_AND_REENABLE,
        accessibilityHint: PASSWORD_HINT_RETRY,
      },
      errorText: ERR,
    });
  });

  it('passwordFixButtonState: saving=true이면 valid 값과 상관없이 비활성·넣는 중…', () => {
    for (const valid of [false, true]) {
      expect(passwordFixButtonState({ valid, saving: true, error: ERR })).toEqual({
        button: {
          label: BTN_CONNECTING,
          disabled: true,
          busy: true,
          accessibilityLabel: BTN_CONNECTING,
        },
        errorText: ERR,
      });
    }
  });

  it('passwordFixButtonState: 공백 오류는 null로 정리한다', () => {
    expect(
      passwordFixButtonState({ valid: true, saving: false, error: '   ' }).errorText,
    ).toBeNull();
  });

  it('detailConnectButtonState: 연결 전 모드는 valid && !saving일 때만 연결하기 활성', () => {
    expect(detailConnectButtonState({ valid: false, saving: false }).button).toMatchObject({
      label: BTN_CONNECT,
      disabled: true,
      busy: false,
    });
    expect(detailConnectButtonState({ valid: true, saving: false }).button).toMatchObject({
      label: BTN_CONNECT,
      disabled: false,
      busy: false,
    });
    expect(detailConnectButtonState({ valid: true, saving: true }).button).toMatchObject({
      label: BTN_CONNECTING,
      disabled: true,
      busy: true,
    });
  });
});

describe('사이트 키 추론·비밀번호 찾기 주소·문구·여백 계산', () => {
  it('resolveDetailSiteKey: footer·loginHost에서 목록 사이트를 정확히 찾고 직접 주소는 custom', () => {
    const hy = detailView({ item: item(), siteKey: 'hanyang', nowMs: NOW });
    const naverForm = detailView({ item: null, siteKey: 'naver', nowMs: NOW });
    const google = detailView({ item: item({ origins: [GOOGLE] }), siteKey: 'google', nowMs: NOW });
    const custom = detailView({
      item: item({ origins: [DBPIA], label: 'dbpia.co.kr' }),
      siteKey: null,
      nowMs: NOW,
    });

    expect(resolveDetailSiteKey(hy)).toBe('hanyang');
    expect(resolveDetailSiteKey(naverForm)).toBe('naver');
    expect(resolveDetailSiteKey(google)).toBe('google');
    expect(resolveDetailSiteKey(custom)).toBe('custom');
    expect(resolveDetailSiteKey(custom, 'naver')).toBe('naver');
  });

  it('resolveForgotUrl: https 주소만 허용하고 없거나 비보안 주소는 null', () => {
    expect(resolveForgotUrl('naver')).toBeNull();
    expect(resolveForgotUrl('custom')).toBeNull();
    expect(resolveForgotUrl('naver', 'https://nid.naver.com/user2/help/pwInquiry')).toBe(
      'https://nid.naver.com/user2/help/pwInquiry',
    );
    expect(resolveForgotUrl('naver', 'http://nid.naver.com/pw')).toBeNull();
    expect(resolveForgotUrl('naver', 'javascript:alert(1)')).toBeNull();
    expect(BTN_FORGOT_PASSWORD).toBe('비밀번호를 잊었어요 ↗');
  });

  it('connectSecurityNote와 formatExampleSay', () => {
    expect(connectSecurityNote()).toBe(SECURITY_NOTE_BASE);
    expect(connectSecurityNote('   ')).toBe(SECURITY_NOTE_BASE);
    expect(connectSecurityNote('2단계 인증이 켜져 있으면 로그인할 때 확인을 넘겨 드려요.')).toBe(
      // D-617: 숫자 '2'와 '단계'가 줄 끝에서 갈라지지 않게 둘째 문장은 새 줄에 둔다.
      `${SECURITY_NOTE_BASE}\n2단계 인증이 켜져 있으면 로그인할 때 확인을 넘겨 드려요.`,
    );
    expect(formatExampleSay('이번 주 과제 뭐 있어?')).toBe('“이번 주 과제 뭐 있어?”');
  });

  it('heroPaddingTop: 일반 화면은 위 108, SE는 위 70에 맞춘다', () => {
    expect(DETAIL_METRICS.heroTop).toBe(108);
    expect(DETAIL_METRICS.heroTopCompact).toBe(70);
    // SE (insets.top=20, header=46 -> 66 + 4 = 70)
    expect(heroPaddingTop(20, true)).toBe(4);
    // iPhone 14 (insets.top=47, header=46 -> 93 + 15 = 108)
    expect(heroPaddingTop(47, false)).toBe(15);
    // 안전 영역이 아주 커도 최소 4px 간격 유지
    expect(heroPaddingTop(70, false)).toBe(4);
  });
});

describe('AccountDetailScreen 구조·접근성·보안 경계', () => {
  it('PasswordField·ConnectForm에 ref를 넘기기만 하고 값을 꺼내거나 vault 서비스를 부르지 않는다', () => {
    const src = read('./AccountDetailScreen.tsx');
    expect(src).toContain("from '../vault/PasswordField'");
    expect(src).toContain('takeRef={passwordForm.takeRef}');
    expect(src).toContain('onValidChange={passwordForm.onValidChange}');
    expect(src).toContain('<ConnectForm');
    expect(src).toContain('<ScreenHeader onPress={onBack} />');
    expect(src).toContain('keyboardShouldPersistTaps="handled"');
    expect(src).toContain('keyboardDismissMode="interactive"');
    expect(src).toContain('accessibilityRole="header"');
    expect(src).toContain('accessibilityRole="alert"');
    expect(src).not.toMatch(/takeRef\.current\s*\(/);
    expect(src).not.toContain('vaultService');
  });

  it('새 파일에 헥스 색·억제 주석·금지 낱말이 없다', () => {
    const banned = ['위임', '매번 Face ID', '자동 사용', '금고', 'eslint-disable', '@ts-ignore'];
    for (const file of ['./detailScreenModel.ts', './AccountDetailScreen.tsx']) {
      const src = read(file);
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      for (const word of banned) expect(src).not.toContain(word);
    }
  });
});

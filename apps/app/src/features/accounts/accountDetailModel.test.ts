import { describe, expect, it } from 'vitest';
import { detailView, type ConnectedDetail, type ConnectDetail } from './accountDetailModel';
import type { AccountItemInput } from './accountStatus';

const NOW = Date.parse('2026-12-08T03:00:00Z'); // 서울 12-08 12:00
const FUTURE = '2026-12-20T00:00:00Z';
const HY = 'https://api.hanyang.ac.kr';

function item(over: Partial<AccountItemInput> = {}): AccountItemInput {
  return {
    id: 'a',
    label: '가짜',
    origins: [HY],
    policy: 'auto',
    generation: 1,
    grantExpiresAt: FUTURE,
    locked: false,
    ...over,
  };
}
const connected = (v: ReturnType<typeof detailView>) => {
  expect(v.mode).toBe('connected');
  return v as ConnectedDetail;
};

describe('연결 전', () => {
  it('목록 사이트', () => {
    const v = detailView({ item: null, siteKey: 'naver', nowMs: NOW }) as ConnectDetail;
    expect(v.mode).toBe('connect');
    expect(v).toMatchObject({
      name: '네이버',
      domain: 'naver.com',
      loginHost: 'nid.naver.com에서만 써요',
    });
    expect(v.examples).toHaveLength(2);
    expect(v.twoFactorNote).toContain('2단계 인증');
    expect(v.tasks).toContain('메일 확인');
    // 시안 B2: 연결 전 한 문장은 '연결하면'으로 시작한다(D-617).
    expect(v.tasks).toBe(
      '연결하면 메일 확인, 카페 글 찾기, 예약 내역 확인을 Labre에게 맡길 수 있어요.',
    );
  });
  it('2단계 안내가 없는 사이트', () => {
    const v = detailView({ item: null, siteKey: 'hanyang', nowMs: NOW }) as ConnectDetail;
    expect(v.twoFactorNote).toBeUndefined();
    expect(v.loginHost).toBe('api.hanyang.ac.kr에서만 써요');
  });
  it('직접 넣은 주소', () => {
    const v = detailView({
      item: null,
      siteKey: null,
      customOrigin: 'https://www.example.kr',
      nowMs: NOW,
    }) as ConnectDetail;
    expect(v).toMatchObject({
      name: 'example.kr',
      domain: 'example.kr',
      examples: [],
      loginHost: 'www.example.kr에서만 써요',
    });
    expect(v.tasks).toBeUndefined();
  });
});

describe('연결됨 - 연결 줄', () => {
  const lines = (lastUsedAt?: string) =>
    connected(detailView({ item: item(), siteKey: 'hanyang', lastUsedAt, nowMs: NOW })).statusLine;
  it('ok: 오늘·어제·그 전·쓴 적 없음', () => {
    expect(lines('2026-12-08T00:12:00Z')).toBe('연결됨 · 오늘 09:12에 썼어요');
    expect(lines('2026-12-07T14:59:00Z')).toBe('연결됨 · 어제 23:59에 썼어요');
    expect(lines('2026-12-07T15:00:00Z')).toBe('연결됨 · 오늘 00:00에 썼어요');
    expect(lines('2026-12-05T00:00:00Z')).toBe('연결됨 · 12월 5일에 썼어요');
    expect(lines(undefined)).toBe('연결됨');
    expect(lines('깨진 값')).toBe('연결됨');
  });
  it('each', () => {
    const v = connected(
      detailView({ item: item({ policy: 'ask' }), siteKey: 'hanyang', nowMs: NOW }),
    );
    expect(v.statusLine).toBe('매번 확인 · 쓸 때마다 물어봐요');
    expect(v.passwordBand).toBeUndefined();
  });
  it('check', () => {
    const v = connected(
      detailView({ item: item({ grantExpiresAt: undefined }), siteKey: 'hanyang', nowMs: NOW }),
    );
    expect(v.statusLine).toBe('자동 로그인 허락이 끝났어요');
  });
  it('password는 statusLine 없이 띠', () => {
    const v = connected(
      detailView({ item: item({ locked: true }), siteKey: 'hanyang', nowMs: NOW }),
    );
    expect(v.statusLine).toBeUndefined();
    expect(v.passwordBand).toEqual({
      title: '비밀번호가 맞지 않아 멈췄어요',
      body: '사이트에서 비밀번호를 바꿨다면 새 비밀번호만 넣어 주세요. Labre는 틀린 비밀번호로 다시 시도하지 않아요.',
    });
    expect(v.passwordLine).toMatchObject({ value: '맞지 않았어요', tone: 'changed' });
  });
});

describe('연결됨 - 로그인 줄', () => {
  it('힌트가 있으면 아이디 줄에 그대로, 없으면 저장돼 있어요', () => {
    expect(
      connected(detailView({ item: item(), siteKey: 'hanyang', hint: '20**1234', nowMs: NOW }))
        .idLine.value,
    ).toBe('20**1234');
    expect(
      connected(detailView({ item: item(), siteKey: 'hanyang', nowMs: NOW })).idLine.value,
    ).toBe('저장돼 있어요');
  });
  it('비밀번호 줄은 점 8개 고정이고 접근성에서 점을 숨긴다', () => {
    const v = connected(detailView({ item: item(), siteKey: 'hanyang', nowMs: NOW }));
    expect(v.passwordLine.value).toBe('••••••••');
    expect(Array.from(v.passwordLine.value)).toHaveLength(8);
    expect(v.passwordLine.accessibilityLabel).toBe('비밀번호 저장됨');
    expect(v.passwordLine.hideValueFromAccessibility).toBe(true);
    expect(v.passwordLine.tone).toBeUndefined();
  });
});

describe('연결됨 - 자동 로그인 줄', () => {
  it('on이고 미래 만료', () => {
    const a = connected(detailView({ item: item(), siteKey: 'hanyang', nowMs: NOW })).autoLogin;
    expect(a).toMatchObject({
      title: 'Labre가 알아서 로그인',
      on: true,
      needsReenable: false,
      sub: '12월 20일까지 · 앱을 열면 저절로 연장돼요',
      note: '끄면 Labre가 쓸 때마다 물어봐요. 끄는 건 Face ID 없이 바로 돼요.',
    });
  });
  it('서울 날짜로 만료일을 적는다', () => {
    const a = connected(
      detailView({
        item: item({ grantExpiresAt: '2026-12-20T15:30:00Z' }),
        siteKey: 'hanyang',
        nowMs: NOW,
      }),
    ).autoLogin;
    expect(a.sub).toBe('12월 21일까지 · 앱을 열면 저절로 연장돼요');
  });
  it('on이지만 만료됐거나 없으면 toggle은 그대로 on, needsReenable', () => {
    for (const grantExpiresAt of [undefined, '2026-12-08T03:00:00Z', 'x']) {
      const a = connected(
        detailView({ item: item({ grantExpiresAt }), siteKey: 'hanyang', nowMs: NOW }),
      ).autoLogin;
      expect(a).toMatchObject({
        on: true,
        needsReenable: true,
        sub: '허락이 끝났어요 · 다시 켜면 돼요',
      });
    }
  });
  it('off', () => {
    const a = connected(
      detailView({ item: item({ policy: 'ask' }), siteKey: 'hanyang', nowMs: NOW }),
    ).autoLogin;
    expect(a).toMatchObject({
      on: false,
      needsReenable: false,
      sub: '꺼져 있어요 · 쓸 때마다 물어봐요',
      note: '켜면 Labre가 알아서 로그인해요. 켤 때 Face ID가 한 번 떠요.',
    });
  });
});

describe('연결됨 - 이름·일 목록·맨 아래 글', () => {
  it('목록 사이트', () => {
    const v = connected(detailView({ item: item(), siteKey: 'hanyang', nowMs: NOW }));
    expect(v).toMatchObject({
      name: '한양대 계정',
      domain: 'hanyang.ac.kr',
      footer: `로그인 주소 ${HY} · 이 주소에서만 써요`,
    });
    expect(v.examples).toHaveLength(3);
    expect(v.tasks).toContain('과제');
  });
  it('직접 넣은 주소는 일 목록과 tasks가 없다', () => {
    const v = connected(
      detailView({
        item: item({ origins: ['https://www.example.kr'] }),
        siteKey: null,
        nowMs: NOW,
      }),
    );
    expect(v).toMatchObject({
      name: 'example.kr',
      domain: 'example.kr',
      examples: [],
      footer: '로그인 주소 https://www.example.kr · 이 주소에서만 써요',
    });
    expect(v.tasks).toBeUndefined();
  });
});

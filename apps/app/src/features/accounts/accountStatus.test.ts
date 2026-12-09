import { describe, expect, it } from 'vitest';
import {
  accountStatus,
  domainOfOrigin,
  rowAction,
  rowSub,
  rowSubTone,
  seoulHm,
  seoulMonthDay,
  siteInfoOf,
  statusTone,
  STATUS_LABEL,
  type AccountItemInput,
} from './accountStatus';

const NOW = Date.parse('2026-12-08T03:00:00Z');
const base: AccountItemInput = {
  id: 'a',
  label: '가짜',
  origins: ['https://api.hanyang.ac.kr'],
  policy: 'auto',
  generation: 1,
  grantExpiresAt: new Date(NOW + 1000).toISOString(),
  locked: false,
};

describe('accountStatus', () => {
  it('auto이고 허락이 남아 있으면 ok', () => {
    expect(accountStatus(base, NOW)).toBe('ok');
  });
  it('만료 정각은 check(nowMs 이하)', () => {
    expect(accountStatus({ ...base, grantExpiresAt: new Date(NOW).toISOString() }, NOW)).toBe(
      'check',
    );
    expect(accountStatus({ ...base, grantExpiresAt: new Date(NOW - 1).toISOString() }, NOW)).toBe(
      'check',
    );
    expect(accountStatus({ ...base, grantExpiresAt: new Date(NOW + 1).toISOString() }, NOW)).toBe(
      'ok',
    );
  });
  it('만료가 없거나 읽을 수 없으면 check', () => {
    expect(accountStatus({ ...base, grantExpiresAt: undefined }, NOW)).toBe('check');
    expect(accountStatus({ ...base, grantExpiresAt: 'not-a-date' }, NOW)).toBe('check');
  });
  it('ask는 each, 만료와 무관', () => {
    expect(accountStatus({ ...base, policy: 'ask', grantExpiresAt: undefined }, NOW)).toBe('each');
  });
  it('locked는 auto·ask·만료보다 우선해 password', () => {
    expect(accountStatus({ ...base, locked: true }, NOW)).toBe('password');
    expect(accountStatus({ ...base, locked: true, policy: 'ask' }, NOW)).toBe('password');
    expect(accountStatus({ ...base, locked: true, grantExpiresAt: undefined }, NOW)).toBe(
      'password',
    );
  });
});

describe('딱지·톤·줄 글', () => {
  it('딱지 글과 톤 표', () => {
    expect(STATUS_LABEL).toEqual({
      ok: '연결됨',
      each: '매번 확인',
      check: '확인 필요',
      password: '비밀번호 확인',
    });
    expect(statusTone).toEqual({ ok: 'accent', each: 'fill', check: 'check', password: 'changed' });
  });
  it('보조 글', () => {
    const site = siteInfoOf(base);
    expect(rowSub(base, site, '20**1234', NOW)).toBe('hanyang.ac.kr · 20**1234');
    expect(rowSub(base, site, undefined, NOW)).toBe('hanyang.ac.kr');
    expect(rowSub({ ...base, policy: 'ask' }, site, '힌트', NOW)).toBe('hanyang.ac.kr · 힌트');
    expect(rowSub({ ...base, grantExpiresAt: undefined }, site, '힌트', NOW)).toBe(
      '자동 로그인 허락이 끝났어요',
    );
    expect(rowSub({ ...base, locked: true }, site, '힌트', NOW)).toBe(
      '비밀번호가 맞지 않아 멈췄어요',
    );
  });
  it('보조 글 색과 오른쪽 동작', () => {
    expect(rowSubTone('password')).toBe('changed');
    expect(rowSubTone('check')).toBe('check');
    expect(rowSubTone('ok')).toBe('secondary');
    expect(rowSubTone('each')).toBe('secondary');
    expect(rowAction('check')).toEqual({ kind: 'reenable', label: '다시 켜기' });
    expect(rowAction('ok')).toEqual({ kind: 'badge' });
    expect(rowAction('each')).toEqual({ kind: 'badge' });
    expect(rowAction('password')).toEqual({ kind: 'badge' });
  });
});

describe('사이트 찾기', () => {
  it('목록 사이트는 키·라벨', () => {
    expect(siteInfoOf(base)).toMatchObject({ siteKey: 'hanyang', name: '한양대 계정' });
    expect(siteInfoOf({ ...base, origins: ['https://nid.naver.com'] })).toMatchObject({
      siteKey: 'naver',
      name: '네이버',
    });
  });
  it('직접 넣은 주소는 https://와 www.를 뗀 도메인', () => {
    expect(siteInfoOf({ ...base, origins: ['https://www.example.kr'] })).toMatchObject({
      siteKey: 'custom',
      name: 'example.kr',
      domain: 'example.kr',
    });
    expect(domainOfOrigin('https://login.example.kr')).toBe('login.example.kr');
  });
  it('origin이 비면 항목 이름', () => {
    expect(siteInfoOf({ ...base, origins: [] }).name).toBe('가짜');
  });
});

describe('서울 시각', () => {
  it('날짜 경계 23:59/00:00', () => {
    const a = Date.parse('2026-12-08T14:59:00Z');
    const b = Date.parse('2026-12-08T15:00:00Z');
    expect(seoulHm(a)).toBe('23:59');
    expect(seoulMonthDay(a)).toBe('12월 8일');
    expect(seoulHm(b)).toBe('00:00');
    expect(seoulMonthDay(b)).toBe('12월 9일');
  });
  it('시 두 자리 0 채움', () => {
    expect(seoulHm(Date.parse('2026-12-07T23:05:00Z'))).toBe('08:05');
  });
});

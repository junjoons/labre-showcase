import { describe, expect, it } from 'vitest';
import {
  ACCOUNT_SITES,
  accountSiteByOrigin,
  isLoginOrigin,
  siteKeySchema,
  type AccountSite,
  type AccountSiteKey,
} from './account-sites';
import { HY_LOGIN_ORIGIN } from './school-login';
import * as root from './index';

const ORIGIN_SHAPE = /^https:\/\/[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::[1-9][0-9]{0,4})?$/;
const entries = Object.entries(ACCOUNT_SITES) as [AccountSiteKey, AccountSite][];

function hostOf(origin: string): string {
  return origin.replace(/^https:\/\//, '').replace(/:[0-9]+$/, '');
}

describe('ACCOUNT_SITES (D-598)', () => {
  it('(가) 모든 origin이 https origin 모양이고 경로·쿼리·@·대문자·끝 점·:443이 없다', () => {
    for (const [key, site] of entries) {
      const o = site.origin;
      expect(o, key).toMatch(ORIGIN_SHAPE);
      expect(o.endsWith(':443'), key).toBe(false);
      expect(o.slice('https://'.length), key).not.toMatch(/[/?#@]/);
      expect(o, key).toBe(o.toLowerCase());
      expect(hostOf(o).endsWith('.'), key).toBe(false);
      expect(new URL(o).origin, key).toBe(o);
      expect(isLoginOrigin(o), key).toBe(true);
    }
  });

  it('(나) origin이 사이트끼리 겹치지 않는다', () => {
    const origins = entries.map(([, s]) => s.origin);
    expect(new Set(origins).size).toBe(origins.length);
  });

  it('(다) hanyang origin은 HY_LOGIN_ORIGIN과 같다', () => {
    expect(ACCOUNT_SITES.hanyang.origin).toBe(HY_LOGIN_ORIGIN);
    expect(ACCOUNT_SITES.hanyang.origin).toBe('https://api.hanyang.ac.kr');
  });

  it('(라) 점 없는 호스트·숫자 IP·localhost origin은 없다', () => {
    for (const [key, site] of entries) {
      const host = hostOf(site.origin);
      expect(host.includes('.'), key).toBe(true);
      expect(host, key).not.toMatch(/^[0-9.]+$/);
      expect(host.split('.').at(-1), key).not.toMatch(/^[0-9]+$/);
      expect(host === 'localhost' || host.endsWith('.localhost'), key).toBe(false);
    }
  });

  it('(마) accountSiteByOrigin은 정확히 같은 origin만 찾는다', () => {
    expect(accountSiteByOrigin('https://api.hanyang.ac.kr')).toBe('hanyang');
    expect(accountSiteByOrigin('https://nid.naver.com')).toBe('naver');
    expect(accountSiteByOrigin('https://accounts.google.com')).toBe('google');
    for (const bad of [
      'https://nid.naver.com.evil.example',
      'https://evil.example',
      'http://nid.naver.com',
      'https://nid.naver.com/',
      'https://NID.naver.com',
      'https://nid.naver.com:443',
      'https://<가림:이메일>',
      'https://accounts.google.com/',
      'https://hanyang.ac.kr',
      '',
      'naver',
    ]) {
      expect(accountSiteByOrigin(bad), bad).toBeUndefined();
    }
  });

  it('(바) 키 열거와 ACCOUNT_SITES 키가 같다', () => {
    expect([...siteKeySchema.options].sort()).toEqual(Object.keys(ACCOUNT_SITES).sort());
    expect(siteKeySchema.options).toEqual(['hanyang', 'naver', 'google']);
    for (const key of Object.keys(ACCOUNT_SITES)) {
      expect(key).toMatch(/^[a-z]+$/);
    }
  });

  it('(사) 모든 사이트에 tasks 한 문장·examples 1~3개·iconKey·분류가 있다', () => {
    for (const [key, site] of entries) {
      expect(site.tasks.trim().length, key).toBeGreaterThan(0);
      expect(site.tasks.trim().endsWith('.'), key).toBe(true);
      expect(site.tasks.slice(0, -1).includes('. '), key).toBe(false);
      expect(site.examples.length, key).toBeGreaterThanOrEqual(1);
      expect(site.examples.length, key).toBeLessThanOrEqual(3);
      for (const ex of site.examples) {
        expect(ex.title.length, key).toBeGreaterThan(0);
        expect(ex.say.length, key).toBeGreaterThan(0);
      }
      expect(site.iconKey.length, key).toBeGreaterThan(0);
      expect(site.label.length, key).toBeGreaterThan(0);
      expect(['school', 'mail_community', 'exam_cert', 'life']).toContain(site.category);
    }
  });

  it('(아) findUrl·forgotUrl이 있으면 https 주소이고 그 사이트 도메인 아래다(지금은 모두 비어 있다)', () => {
    for (const [key, site] of entries) {
      for (const url of [site.findUrl, site.forgotUrl]) {
        if (url === undefined) continue;
        const u = new URL(url);
        expect(u.protocol, key).toBe('https:');
        expect(u.username + u.password, key).toBe('');
        expect(u.hostname === site.domain || u.hostname.endsWith(`.${site.domain}`), key).toBe(
          true,
        );
      }
      expect(site.findUrl, key).toBeUndefined();
      expect(site.forgotUrl, key).toBeUndefined();
    }
  });

  it('origin의 호스트는 표시용 domain 아래다', () => {
    for (const [key, site] of entries) {
      const host = hostOf(site.origin);
      expect(host === site.domain || host.endsWith(`.${site.domain}`), key).toBe(true);
    }
  });

  it('카드가 정한 값(이름·도메인·글·예시)', () => {
    expect(ACCOUNT_SITES.hanyang).toMatchObject({
      label: '한양대 계정',
      domain: 'hanyang.ac.kr',
      loginName: 'HY-ON',
      category: 'school',
      tasks: '과제·마감 확인, 강의자료 열기, 공지 읽기를 Labre에게 맡길 수 있어요.',
      examples: [
        { title: '마감·과제 확인', say: '이번 주 과제 뭐 있어?' },
        { title: '강의자료 열기', say: '과목A 기출 올라왔는지 봐줘' },
        { title: '공지 읽기', say: '캡스톤 공지 새로 뜬 거 있어?' },
      ],
    });
    expect(ACCOUNT_SITES.naver).toMatchObject({
      label: '네이버',
      origin: 'https://nid.naver.com',
      domain: 'naver.com',
      iconKey: 'letter:N',
      tasks: '메일 확인, 카페 글 찾기, 예약 내역 확인을 Labre에게 맡길 수 있어요.',
      examples: [
        { title: '메일 확인', say: '교수님 메일 온 거 있어?' },
        { title: '카페 글 찾기', say: '동아리 카페 공지 찾아줘' },
      ],
      twoFactorNote: '2단계 인증이 켜져 있으면 로그인할 때 확인을 넘겨 드려요.',
    });
    expect(ACCOUNT_SITES.google).toMatchObject({
      label: '구글',
      origin: 'https://accounts.google.com',
      domain: 'google.com',
      iconKey: 'letter:G',
      tasks: '지메일·드라이브 찾기를 Labre에게 맡길 수 있어요.',
      examples: [{ title: '메일 찾기', say: '지난주 교수님이 보낸 메일 찾아줘' }],
      twoFactorNote: '2단계 인증이 켜져 있으면 로그인할 때 확인을 넘겨 드려요.',
    });
  });

  it('패키지 첫 입구에서 다시 내보낸다', () => {
    expect(root.ACCOUNT_SITES).toBe(ACCOUNT_SITES);
    expect(root.accountSiteByOrigin).toBe(accountSiteByOrigin);
    expect(root.siteKeySchema).toBe(siteKeySchema);
  });
});

describe('isLoginOrigin (D-598, 직접 넣은 주소 검사)', () => {
  it('https origin 모양에 점 있는 호스트만 받는다', () => {
    for (const ok of [
      'https://login.example.ac.kr',
      'https://example.com',
      'https://sub-domain.example.co.kr:8443',
      'https://xn--3e0b707e.kr',
    ]) {
      expect(isLoginOrigin(ok), ok).toBe(true);
    }
  });

  it('위조·모양 틀린 주소를 거부한다', () => {
    for (const bad of [
      'http://example.com',
      'https://example.com/',
      'https://example.com/login',
      'https://example.com?x=1',
      'https://example.com#a',
      'https://user@example.com',
      'https://user:pw@example.com',
      'https://example.com@evil.example',
      'https://Example.com',
      'https://example.com.',
      'https://example..com',
      'https://-example.com',
      'https://example-.com',
      'https://example.com:443',
      'https://example.com:0',
      'https://example.com:99999',
      'https://127.0.0.1',
      'https://<가림:ip>:8443',
      'https://0x7f.1',
      'https://<가림:ip>',
      'https://localhost',
      'https://foo.localhost',
      'https://intranet',
      'https://[::1]',
      ' https://example.com',
      'https://example.com ',
      'javascript:alert(1)',
      '',
    ]) {
      expect(isLoginOrigin(bad), bad).toBe(false);
    }
  });
});

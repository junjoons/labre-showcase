import { describe, expect, it } from 'vitest';
import {
  connectedSiteKeysOf,
  PICKER_DESC,
  PICKER_TITLE,
  pickerAddressState,
  pickerOpenTarget,
  pickerRows,
} from './accountPickerModel';

describe('사이트 고르기 줄(D-623)', () => {
  it('한양대가 맨 위이고 목록 사이트가 모두 나온다', () => {
    const rows = pickerRows([]);
    expect(rows.map((r) => r.siteKey)).toEqual(['hanyang', 'naver', 'google']);
    expect(rows.map((r) => r.name)).toEqual(['한양대 계정', '네이버', '구글']);
    for (const r of rows) {
      expect(r.sub.length).toBeGreaterThan(0);
      expect(r.connected).toBe(false);
      expect(r.pressable).toBe(true);
    }
  });
  it('연결된 사이트는 연결됨이고 누를 수 없으며 접근성 글이 "<이름>, 연결됨"', () => {
    const rows = pickerRows(['hanyang']);
    expect(rows[0]).toMatchObject({
      siteKey: 'hanyang',
      connected: true,
      pressable: false,
      a11yLabel: '한양대 계정, 연결됨',
    });
    expect(rows[1]).toMatchObject({
      connected: false,
      pressable: true,
      a11yLabel: '네이버, 연결하기',
    });
  });
  it('연결된 사이트가 여러 개여도 각 줄이 따로 정해진다', () => {
    const rows = pickerRows(['naver', 'google']);
    expect(rows.map((r) => r.connected)).toEqual([false, true, true]);
  });
  it('시트 글', () => {
    expect(PICKER_TITLE).toBe('어느 계정을 연결할까요?');
    expect(PICKER_DESC).toBe('고르면 대화에 칸이 열려요. 넣은 내용은 대화에 남지 않아요.');
  });
});

describe('연결된 목록 사이트 키 뽑기(D-623)', () => {
  it('목록 키만 남기고 직접 넣은 주소(origin)는 뺀다', () => {
    expect(connectedSiteKeysOf(['naver', 'https://dbpia.co.kr'], false)).toEqual(['naver']);
  });
  it('한양대는 schoolConnected가 알려 준다', () => {
    expect(connectedSiteKeysOf([], true)).toEqual(['hanyang']);
    expect(connectedSiteKeysOf(['google'], true)).toEqual(['hanyang', 'google']);
  });
  it('값이 없으면(금고 안 읽음) 빈 목록', () => {
    expect(connectedSiteKeysOf(undefined, false)).toEqual([]);
  });
});

describe('주소 입력 상태(D-623)', () => {
  it('빈 글은 empty이고 단추 target이 없다', () => {
    const s = pickerAddressState('');
    expect(s.kind).toBe('empty');
    expect(pickerOpenTarget(s)).toBeNull();
    expect(pickerAddressState('   ').kind).toBe('empty');
  });
  it('정상 주소는 https origin만 custom target으로 알린다', () => {
    const s = pickerAddressState('https://www.dbpia.co.kr/member/login?ret=%2Fpd');
    expect(s).toMatchObject({
      kind: 'preview',
      origin: 'https://www.dbpia.co.kr',
      displayDomain: 'dbpia.co.kr',
      trimmed: true,
      target: { kind: 'custom', origin: 'https://www.dbpia.co.kr' },
    });
    expect(pickerOpenTarget(s)).toEqual({ kind: 'custom', origin: 'https://www.dbpia.co.kr' });
  });
  it('뒤 경로가 없으면 trimmed가 false', () => {
    const s = pickerAddressState('https://dbpia.co.kr');
    expect(s).toMatchObject({ kind: 'preview', trimmed: false });
  });
  it('목록 사이트와 같은 주소는 site target이다(custom이 아님)', () => {
    const s = pickerAddressState('https://nid.naver.com/nidlogin.login');
    expect(s).toMatchObject({ kind: 'preview', listedSite: 'naver' });
    expect(pickerOpenTarget(s)).toEqual({ kind: 'site', site: 'naver' });
  });
  it('http 주소는 오류 글이고 단추 target이 없다', () => {
    const s = pickerAddressState('http://dbpia.co.kr');
    expect(s.kind).toBe('error');
    expect(pickerOpenTarget(s)).toBeNull();
  });
  it('읽지 못하는 글은 오류 글이다', () => {
    for (const bad of ['javascript:alert(1)', 'not a link', 'https://localhost']) {
      const s = pickerAddressState(bad);
      expect(s.kind, bad).toBe('error');
      expect(pickerOpenTarget(s), bad).toBeNull();
    }
  });
});

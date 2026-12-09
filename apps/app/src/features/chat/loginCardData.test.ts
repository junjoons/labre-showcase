import { describe, expect, it, vi } from 'vitest';
import { HY_LOGIN_ORIGIN } from '../../../../../packages/shared/src/school-login';
import { connectedSitesOf, createLoginResultSender, itemForCard } from './loginCardData';

const item = (id: string, ...origins: string[]) => ({ id, origins });

describe('connectedSitesOf', () => {
  it('목록 사이트는 키로, 직접 넣은 주소는 origin으로 돌려주고 한양대는 뺀다', () => {
    expect(
      connectedSitesOf([
        item('a', 'https://nid.naver.com'),
        item('b', HY_LOGIN_ORIGIN),
        item('c', 'https://dbpia.co.kr'),
        item('d', 'https://accounts.google.com', 'https://dbpia.co.kr'),
      ]),
    ).toEqual(['naver', 'https://dbpia.co.kr', 'google']);
  });
  it('비어 있으면 빈 목록', () => {
    expect(connectedSitesOf([])).toEqual([]);
  });
  it('하위 도메인·끝 슬래시가 다른 주소는 목록 사이트로 보지 않는다', () => {
    expect(connectedSitesOf([item('a', 'https://nid.naver.com/')])).toEqual([
      'https://nid.naver.com/',
    ]);
  });
});

describe('itemForCard', () => {
  const items = [item('a', 'https://nid.naver.com'), item('b', 'https://dbpia.co.kr')];
  it('목록 사이트는 코드 목록의 origin으로, 직접 주소는 카드 origin으로 찾는다', () => {
    expect(itemForCard(items, 'naver')?.id).toBe('a');
    expect(itemForCard(items, 'custom', 'https://dbpia.co.kr')?.id).toBe('b');
  });
  it('없거나 origin이 비면 null', () => {
    expect(itemForCard(items, 'google')).toBeNull();
    expect(itemForCard(items, 'custom')).toBeNull();
    expect(itemForCard(items, 'custom', 'https://riss.kr')).toBeNull();
  });
});

describe('createLoginResultSender', () => {
  it('동의가 있으면 사이트까지 그대로 보낸다(생략은 한양대)', async () => {
    const send = vi.fn(async () => undefined);
    const s = createLoginResultSender({ needsConsent: () => false, openConsent: vi.fn(), send });
    await s.send('c1', 'saved', 'naver');
    await s.send('c2', 'cancelled');
    expect(send.mock.calls).toEqual([
      ['c1', 'saved', 'naver'],
      ['c2', 'cancelled', 'hanyang'],
    ]);
  });
  it('동의가 없으면 /consent를 열고 보류했다가 동의한 뒤 한 번만 보낸다', async () => {
    let consent = false;
    const send = vi.fn(async () => undefined);
    const openConsent = vi.fn();
    const s = createLoginResultSender({ needsConsent: () => !consent, openConsent, send });
    await s.send('c1', 'saved', 'custom');
    expect(openConsent).toHaveBeenCalledTimes(1);
    expect(send).not.toHaveBeenCalled();
    await s.release();
    expect(send).not.toHaveBeenCalled();
    consent = true;
    await s.release();
    await s.release();
    expect(send.mock.calls).toEqual([['c1', 'saved', 'custom']]);
  });
});

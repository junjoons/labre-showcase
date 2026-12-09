import { describe, expect, it } from 'vitest';
import type { AccountItemInput } from './accountStatus';
import { siteKeySchema } from '../../../../../packages/shared/src/account-sites';
import {
  listView,
  othersSectionSub,
  settingsRowView,
  shortSiteTasks,
  sitePickerRows,
  type ListInput,
} from './accountsListModel';

const NOW = Date.parse('2026-12-08T03:00:00Z'); // 서울 12:00
const FUTURE = new Date(NOW + 86_400_000).toISOString();

const HY = 'https://api.hanyang.ac.kr';
const NAVER = 'https://nid.naver.com';
const GOOGLE = 'https://accounts.google.com';

function item(id: string, origin: string, over: Partial<AccountItemInput> = {}): AccountItemInput {
  return {
    id,
    label: id,
    origins: [origin],
    policy: 'auto',
    generation: 1,
    grantExpiresAt: FUTURE,
    locked: false,
    ...over,
  };
}
const ok = (id: string, origin: string) => item(id, origin);
const each = (id: string, origin: string) =>
  item(id, origin, { policy: 'ask', grantExpiresAt: undefined });
const check = (id: string, origin: string) => item(id, origin, { grantExpiresAt: undefined });
const pw = (id: string, origin: string) => item(id, origin, { locked: true });

function input(items: AccountItemInput[], over: Partial<ListInput> = {}): ListInput {
  return {
    items,
    hints: {},
    stoppedAt: null,
    recoveryUnacked: false,
    log: [],
    nowMs: NOW,
    ...over,
  };
}

describe('줄 구역과 순서', () => {
  it('한양대는 학교, 나머지는 사이트', () => {
    const v = listView(input([ok('n', NAVER), ok('h', HY), ok('c', 'https://www.example.kr')]));
    expect(v.schoolRows.map((r) => r.id)).toEqual(['h']);
    expect(v.siteRows.map((r) => r.id)).toEqual(['n', 'c']);
    expect(v.siteRows[1]).toMatchObject({ siteKey: 'custom', name: 'example.kr' });
    expect(v.schoolRows[0]).toMatchObject({
      siteKey: 'hanyang',
      tag: { label: '연결됨', tone: 'accent' },
    });
  });
  it('구역 안 순서는 password → check → ok → each, 같으면 입력 순서', () => {
    const v = listView(
      input([
        each('e1', NAVER),
        ok('o1', GOOGLE),
        check('c1', NAVER),
        ok('o2', NAVER),
        pw('p1', GOOGLE),
        pw('p2', NAVER),
        each('e2', GOOGLE),
      ]),
    );
    expect(v.siteRows.map((r) => r.id)).toEqual(['p1', 'p2', 'c1', 'o1', 'o2', 'e1', 'e2']);
  });
  it('힌트가 줄 보조 글에 들어가고 check에는 동작이 붙는다', () => {
    const v = listView(input([ok('n', NAVER), check('g', GOOGLE)], { hints: { n: '내**' } }));
    expect(v.siteRows.find((r) => r.id === 'n')).toMatchObject({
      sub: 'naver.com · 내**',
      subTone: 'secondary',
    });
    expect(v.siteRows.find((r) => r.id === 'g')).toMatchObject({
      sub: '자동 로그인 허락이 끝났어요',
      subTone: 'check',
      action: { kind: 'reenable', label: '다시 켜기' },
    });
  });
});

describe('머리 요약', () => {
  it('항목 0개', () => {
    const v = listView(input([]));
    expect(v.summary).toEqual({ text: 'Labre가 대신 로그인할 계정이에요' });
    expect(v.empty).toBe(true);
    expect(v.count).toBe(0);
    expect(v.showStopAll).toBe(false);
  });
  it('문제 없음', () => {
    expect(listView(input([ok('a', HY), each('b', NAVER)])).summary).toEqual({
      text: '2개 연결됨',
    });
  });
  it('password 1개와 2개', () => {
    expect(listView(input([ok('a', HY), pw('b', NAVER)])).summary).toEqual({
      text: '2개 연결 · ',
      emphasis: { text: '1개는 비밀번호 확인이 필요해요', tone: 'changed' },
    });
    expect(
      listView(input([pw('a', HY), pw('b', NAVER), ok('c', GOOGLE)])).summary.emphasis,
    ).toEqual({
      text: '2개는 비밀번호 확인이 필요해요',
      tone: 'changed',
    });
  });
  it('check만 있으면 check 강조', () => {
    expect(listView(input([ok('a', HY), check('b', NAVER), check('c', GOOGLE)])).summary).toEqual({
      text: '3개 연결 · ',
      emphasis: { text: '2개는 자동 로그인을 다시 켜야 해요', tone: 'check' },
    });
  });
  it('password와 check가 같이 있으면 password가 이긴다', () => {
    expect(listView(input([check('a', HY), pw('b', NAVER)])).summary.emphasis?.tone).toBe(
      'changed',
    );
  });
  it('멈춤', () => {
    const v = listView(
      input([each('a', HY), each('b', NAVER)], { stoppedAt: '2026-12-08T00:00:00Z' }),
    );
    expect(v.summary).toEqual({ text: '2개 연결 · 자동 로그인 멈춤' });
  });
});

describe('보안 구역', () => {
  it('복구 코드', () => {
    expect(listView(input([], { recoveryUnacked: true })).security.recovery.sub).toBe(
      '복구 코드 없음 · 만들기',
    );
    expect(listView(input([], { recoveryUnacked: false })).security.recovery.sub).toBe(
      '만들어 둠 · 잃었으면 새로 만들기',
    );
  });
  const at = (iso: string, label: string) => ({ at: iso, label });
  const T = '2026-12-08T01:00:00Z';
  it('오늘 기록 0건', () => {
    expect(listView(input([], { log: [] })).security.log.sub).toBe('오늘은 쓰지 않았어요');
    expect(
      listView(input([], { log: [at('2026-12-07T01:00:00Z', '네이버')] })).security.log.sub,
    ).toBe('오늘은 쓰지 않았어요');
  });
  it('한 사이트', () => {
    expect(
      listView(input([], { log: [at(T, '한양대 계정'), at(T, '한양대 계정')] })).security.log.sub,
    ).toBe('오늘 2번 · 한양대 계정');
  });
  it('둘이면 많이 쓴 순, 끝의 계정은 뗀다', () => {
    const log = [
      at(T, '네이버'),
      at(T, '한양대 계정'),
      at(T, '한양대 계정'),
      at(T, '네이버'),
      at(T, '한양대 계정'),
    ];
    expect(listView(input([], { log })).security.log.sub).toBe('오늘 5번 · 한양대 3, 네이버 2');
  });
  it('셋 이상이면 외 m곳', () => {
    const log = [at(T, 'A'), at(T, 'A'), at(T, 'B'), at(T, 'C'), at(T, 'D')];
    expect(listView(input([], { log })).security.log.sub).toBe('오늘 5번 · A 2, B 1 외 2곳');
  });
  it('서울 날짜 경계 23:59와 00:00', () => {
    const now = Date.parse('2026-12-08T10:00:00Z'); // 서울 12-08 19:00
    const log = [
      at('2026-12-07T14:59:59Z', '어제'), // 서울 12-07 23:59:59
      at('2026-12-07T15:00:00Z', '오늘'), // 서울 12-08 00:00
      at('2026-12-08T14:59:59Z', '오늘'), // 서울 12-08 23:59:59
      at('2026-12-08T15:00:00Z', '내일'), // 서울 12-09 00:00
    ];
    expect(listView(input([], { log, nowMs: now })).security.log.sub).toBe('오늘 2번 · 오늘');
  });
});

describe('멈춤 띠', () => {
  const stoppedAt = '2026-12-08T00:05:00Z'; // 서울 12-08 09:05
  it('auto가 없고 stoppedAt이 있으면 띠', () => {
    const v = listView(input([each('a', HY)], { stoppedAt }));
    expect(v.stoppedBand).toEqual({
      title: '12월 8일 09:05에 모두 멈췄어요',
      body: 'Labre는 쓸 때마다 물어봐요. 다시 켜도 비밀번호를 다시 넣지 않아도 돼요.',
      action: '모두 다시 켜기',
    });
    expect(v.showStopAll).toBe(false);
  });
  it('시각은 서울 기준 0 채움', () => {
    const v = listView(input([each('a', HY)], { stoppedAt: '2026-01-01T15:03:00Z' }));
    expect(v.stoppedBand?.title).toBe('1월 2일 00:03에 모두 멈췄어요');
  });
  it('auto가 하나라도 있으면 띠가 없고 모두 멈추기를 보인다', () => {
    const v = listView(input([each('a', HY), ok('b', NAVER)], { stoppedAt }));
    expect(v.stoppedBand).toBeNull();
    expect(v.showStopAll).toBe(true);
  });
  it('항목 0개이면 띠가 없다', () => {
    expect(listView(input([], { stoppedAt })).stoppedBand).toBeNull();
  });
  it('stoppedAt이 없으면 띠가 없다', () => {
    expect(listView(input([each('a', HY)])).stoppedBand).toBeNull();
  });
});

describe('settingsRowView', () => {
  const s = (items: AccountItemInput[], stoppedAt: string | null = null) =>
    settingsRowView({ items, stoppedAt, nowMs: NOW });
  it('항목 0개', () => {
    expect(s([])).toEqual({ text: '학교 계정 연결하기', tone: 'secondary', siteKeys: [] });
  });
  it('password 하나와 여럿', () => {
    expect(s([ok('a', HY), pw('b', NAVER)])).toMatchObject({
      text: '네이버 비밀번호 확인이 필요해요',
      tone: 'changed',
    });
    expect(s([pw('a', HY), pw('b', NAVER), pw('c', GOOGLE)])).toMatchObject({
      text: '한양대 계정 외 2개 확인이 필요해요',
      tone: 'changed',
    });
  });
  it('check', () => {
    expect(s([ok('a', HY), check('b', GOOGLE)])).toMatchObject({
      text: '구글 자동 로그인을 다시 켜 주세요',
      tone: 'check',
    });
  });
  it('password가 check보다 급하다', () => {
    expect(s([check('a', HY), pw('b', NAVER)]).tone).toBe('changed');
  });
  it('멈춤', () => {
    expect(s([each('a', HY)], '2026-12-08T00:00:00Z')).toMatchObject({
      text: '자동 로그인 멈춤',
      tone: 'secondary',
    });
  });
  it('문제 없음', () => {
    expect(s([ok('a', HY), each('b', NAVER)])).toMatchObject({
      text: '2개 연결됨',
      tone: 'secondary',
    });
    expect(s([each('a', HY)])).toMatchObject({ text: '1개 연결됨' });
  });
  it('아이콘 키는 입력 순서로 최대 4개', () => {
    const items = [
      ok('a', NAVER),
      ok('b', HY),
      ok('c', 'https://x.example.kr'),
      ok('d', GOOGLE),
      ok('e', HY),
    ];
    expect(s(items).siteKeys).toEqual(['naver', 'hanyang', 'custom', 'google']);
  });
});

describe('sitePickerRows', () => {
  it('한양대는 항상 제외, 연결한 사이트도 제외', () => {
    expect(sitePickerRows([], '', 'all').map((r) => r.siteKey)).toEqual(['naver', 'google']);
    expect(sitePickerRows(['naver'], '', 'all').map((r) => r.siteKey)).toEqual(['google']);
  });
  it('줄 모양', () => {
    expect(sitePickerRows([], '', 'all')[0]).toMatchObject({
      siteKey: 'naver',
      name: '네이버',
      category: 'mail_community',
    });
    expect(sitePickerRows([], '', 'all')[0]!.tasks).toContain('메일 확인');
  });
  it('부분 일치는 앞뒤 공백·대소문자 무시, label·domain·origin 안에서', () => {
    expect(sitePickerRows([], '  NAV ', 'all').map((r) => r.siteKey)).toEqual(['naver']);
    expect(sitePickerRows([], '네이', 'all').map((r) => r.siteKey)).toEqual(['naver']);
    expect(sitePickerRows([], 'google.com', 'all').map((r) => r.siteKey)).toEqual(['google']);
    expect(sitePickerRows([], 'accounts.', 'all').map((r) => r.siteKey)).toEqual(['google']);
    expect(sitePickerRows([], '   ', 'all')).toHaveLength(2);
  });
  it('분류', () => {
    expect(sitePickerRows([], '', 'mail_community')).toHaveLength(2);
    expect(sitePickerRows([], '', 'exam_cert')).toEqual([]);
    expect(sitePickerRows([], '', 'life')).toEqual([]);
  });
  it('결과가 없으면 빈 배열', () => {
    expect(sitePickerRows([], '없는사이트', 'all')).toEqual([]);
  });
});

describe('목록의 다른 사이트 구역(D-617 시안 대조)', () => {
  it('사이트 줄 아래 글은 시안처럼 짧은 일 목록이다(긴 문장이 잘리지 않게)', () => {
    expect(shortSiteTasks('naver')).toBe('메일 확인·카페 글 찾기');
    expect(shortSiteTasks('google')).toBe('지메일·드라이브 찾기');
    expect(shortSiteTasks('hanyang')).toBe('과제·마감 확인, 강의자료·공지 읽기');
    for (const key of siteKeySchema.options) {
      expect(shortSiteTasks(key).length).toBeGreaterThan(0);
      expect(shortSiteTasks(key)).not.toContain('Labre에게');
    }
  });
  it('구역 설명: 아무것도 없으면 고르면 바로 넣어요, 하나라도 있으면 연결하면 맡길 수 있어요', () => {
    expect(othersSectionSub(false)).toBe('고르면 바로 넣어요');
    expect(othersSectionSub(true)).toBe('연결하면 맡길 수 있어요');
  });
});

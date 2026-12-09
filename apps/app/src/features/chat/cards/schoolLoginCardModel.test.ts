import { describe, expect, it } from 'vitest';
import {
  schoolLoginCardBody,
  schoolLoginCardRef,
} from '../../../../../../packages/shared/src/index';
import { buildLive } from '../liveModel';
import { displayDomain, schoolLoginCardView } from './schoolLoginCardModel';

describe('schoolLoginCardView', () => {
  const base = {
    site: 'hanyang' as const,
    variant: 'connect' as const,
    state: 'active' as const,
    valid: true,
    saving: false,
    hasOnConnect: true,
    hasOnLater: true,
    error: null,
  };

  it('활성 카드(connect)의 제목·부제·버튼·자물쇠 줄을 만든다', () => {
    const v = schoolLoginCardView(base);
    expect(v.collapsed).toBe(false);
    if (v.collapsed) return;
    expect(v.title).toBe('한양대 계정 연결');
    expect(v.subtitle).toBe('hanyang.ac.kr · HY-ON 아이디');
    expect(v.description).toBeNull();
    expect(v.connectLabel).toBe('연결하기');
    expect(v.laterLabel).toBe('나중에');
    expect(v.lockNote).toBe('휴대폰에서 암호화돼 Labre도 못 봐요');
    expect(v.connectDisabled).toBe(false);
    expect(v.laterDisabled).toBe(false);
    expect(v.error).toBeNull();
  });

  it('fix_item 변형은 다시 넣어 달라는 안내를 쓴다', () => {
    const v = schoolLoginCardView({ ...base, variant: 'fix_item' });
    expect(v.collapsed).toBe(false);
    if (v.collapsed) return;
    expect(v.description).toContain('다시 넣어 주세요');
  });

  it('처리기가 없으면 각 버튼을 막는다', () => {
    const noConnect = schoolLoginCardView({ ...base, hasOnConnect: false });
    expect(noConnect.collapsed).toBe(false);
    if (!noConnect.collapsed) {
      expect(noConnect.connectDisabled).toBe(true);
      expect(noConnect.laterDisabled).toBe(false);
    }

    const noLater = schoolLoginCardView({ ...base, hasOnLater: false });
    expect(noLater.collapsed).toBe(false);
    if (!noLater.collapsed) {
      expect(noLater.connectDisabled).toBe(false);
      expect(noLater.laterDisabled).toBe(true);
    }

    const noHandlers = schoolLoginCardView({ ...base, hasOnConnect: false, hasOnLater: false });
    expect(noHandlers.collapsed).toBe(false);
    if (!noHandlers.collapsed) {
      expect(noHandlers.connectDisabled).toBe(true);
      expect(noHandlers.laterDisabled).toBe(true);
    }
  });

  it('입력이 비어 있거나 저장 중이면 연결하기를 막고, 저장 중엔 나중에 할게요도 막는다', () => {
    const invalid = schoolLoginCardView({ ...base, valid: false });
    expect(invalid.collapsed).toBe(false);
    if (!invalid.collapsed) {
      expect(invalid.connectDisabled).toBe(true);
      expect(invalid.laterDisabled).toBe(false);
    }

    const saving = schoolLoginCardView({ ...base, saving: true });
    expect(saving.collapsed).toBe(false);
    if (!saving.collapsed) {
      expect(saving.connectDisabled).toBe(true);
      expect(saving.laterDisabled).toBe(true);
      expect(saving.connectLabel).toBe('넣는 중…');
    }
  });

  it('오류 문구가 있으면 그대로 싣고 빈 문자열은 숨긴다', () => {
    const withErr = schoolLoginCardView({ ...base, error: 'Face ID를 확인하지 못했어요' });
    expect(withErr.collapsed).toBe(false);
    if (!withErr.collapsed) expect(withErr.error).toBe('Face ID를 확인하지 못했어요');

    const blank = schoolLoginCardView({ ...base, error: '   ' });
    expect(blank.collapsed).toBe(false);
    if (!blank.collapsed) expect(blank.error).toBeNull();
  });

  it('done 접힌 모습은 연결됨 제목과 연결된 계정 보기 단추 글을 가진다', () => {
    const v = schoolLoginCardView({ ...base, state: 'done' });
    expect(v).toEqual({
      collapsed: true,
      state: 'done',
      title: '한양대 계정 연결됨',
      action: '연결된 계정 보기 ›',
    });
  });

  it('dismissed·expired·superseded 접힌 모습은 각각 한 줄 안내다', () => {
    const dismissed = schoolLoginCardView({ ...base, state: 'dismissed' });
    expect(dismissed.collapsed).toBe(true);
    if (dismissed.collapsed && dismissed.state !== 'done') {
      expect(dismissed.state).toBe('dismissed');
      expect(dismissed.line.length).toBeGreaterThan(0);
    }

    const expired = schoolLoginCardView({ ...base, state: 'expired' });
    expect(expired).toEqual({
      collapsed: true,
      state: 'expired',
      line: '연결 시간이 지났어요. 로그인 연결을 이어서 다시 만들어 볼게요.',
    });
    const expiredLine = expired.collapsed && expired.state !== 'done' ? expired.line : '';
    for (const w of ['다시 말씀', '다시 말해', '다시 시키려면', '한 번 더 말씀']) {
      expect(expiredLine).not.toContain(w);
    }
    expect(expiredLine).toMatch(/요\.$/);

    const superseded = schoolLoginCardView({ ...base, state: 'superseded' });
    expect(superseded.collapsed).toBe(true);
    if (superseded.collapsed && superseded.state !== 'done') {
      expect(superseded.state).toBe('superseded');
      expect(superseded.line.length).toBeGreaterThan(0);
    }
  });
});

describe('모르는 site·custom 카드 (D-598)', () => {
  const CID = '22222222-2222-4222-8222-222222222222';
  const FUTURE = '2099-01-01T00:00:00Z';
  const NOW = Date.parse('2026-12-08T00:00:00Z');
  const row = (card: Record<string, unknown>, body: string) => ({
    id: 'm1',
    direction: 'out',
    body,
    card_ref: schoolLoginCardRef(CID),
    card: { type: 'school_login', card_id: CID, expires_at: FUTURE, ...card },
    created_at: '2026-12-08T00:00:00Z',
  });
  const live = (card: Record<string, unknown>, body: string) =>
    buildLive({ messages: [row(card, body)], tasks: [], approvals: [] }, NOW);

  it('뷰 함수는 모르는 site·custom이 와도 던지지 않는다', () => {
    const base = {
      variant: 'connect' as const,
      valid: true,
      hasOnConnect: true,
      hasOnLater: true,
    };
    for (const site of ['naver', 'google', 'custom', 'everytime', '']) {
      for (const state of ['active', 'done', 'dismissed', 'expired', 'superseded'] as const) {
        const input = { ...base, state, site } as unknown as Parameters<
          typeof schoolLoginCardView
        >[0];
        expect(() => schoolLoginCardView(input), `${site} ${state}`).not.toThrow();
        const v = schoolLoginCardView(input);
        expect(JSON.stringify(v), site).not.toContain('undefined');
      }
    }
    const naver = schoolLoginCardView({ ...base, state: 'active', site: 'naver' });
    expect(naver.collapsed).toBe(false);
    if (!naver.collapsed) expect(naver.title).toBe('네이버 연결');
  });

  it('네이버·구글·직접 주소·fix_password 카드는 이제 카드로 그리고, 모양이 틀린 카드만 고정 글 말풍선으로 둔다', () => {
    const cards: [Record<string, unknown>, Record<string, unknown>][] = [
      [{ site: 'naver' }, { site: 'naver', variant: 'connect' }],
      [
        { site: 'google', by: 'student' },
        { site: 'google', by: 'student' },
      ],
      [
        { site: 'custom', origin: 'https://login.example.com' },
        { site: 'custom', origin: 'https://login.example.com' },
      ],
      [
        { site: 'hanyang', variant: 'fix_password' },
        { site: 'hanyang', variant: 'fix_password' },
      ],
    ];
    for (const [card, want] of cards) {
      let items: ReturnType<typeof buildLive> = [];
      const body = schoolLoginCardBody(card.site as 'naver');
      expect(() => (items = live(card, body)), JSON.stringify(card)).not.toThrow();
      expect(items, JSON.stringify(card)).toEqual([
        expect.objectContaining({ id: 'm1', kind: 'school_login', state: 'active', ...want }),
      ]);
    }
    for (const bad of [
      { site: 'custom' },
      { site: 'naver', origin: 'https://nid.naver.com' },
      { site: 'unknown' },
    ]) {
      const items = live(bad, '고정 글');
      expect(items, JSON.stringify(bad)).toEqual([
        expect.objectContaining({ id: 'm1', kind: 'labre', text: '고정 글' }),
      ]);
    }
  });

  it('한양대 카드는 by student가 붙어도 지금처럼 카드로 그린다', () => {
    const items = live({ site: 'hanyang', by: 'student' }, schoolLoginCardBody('hanyang'));
    expect(items).toEqual([
      expect.objectContaining({
        kind: 'school_login',
        site: 'hanyang',
        variant: 'connect',
        state: 'active',
      }),
    ]);
  });
});

describe('카드 문구(D-621)', () => {
  const base = {
    variant: 'connect' as const,
    state: 'active' as const,
    valid: true,
    hasOnConnect: true,
    hasOnLater: true,
  };
  const active = (over: Partial<Parameters<typeof schoolLoginCardView>[0]> & { site: string }) => {
    const v = schoolLoginCardView({ ...base, ...over });
    if (v.collapsed) throw new Error('접힌 모습');
    return v;
  };

  it('사이트 다섯 가지의 머리 글·부제·보안 줄', () => {
    const rows = [
      [
        { site: 'hanyang' },
        '한양대 계정 연결',
        'hanyang.ac.kr · HY-ON 아이디',
        '휴대폰에서 암호화돼 Labre도 못 봐요',
      ],
      [
        { site: 'naver' },
        '네이버 연결',
        'naver.com',
        'nid.naver.com 로그인에만 써요 · Labre도 못 봐요',
      ],
      [
        { site: 'google' },
        '구글 연결',
        'google.com',
        'accounts.google.com 로그인에만 써요 · Labre도 못 봐요',
      ],
      [
        { site: 'custom', origin: 'https://dbpia.co.kr', by: 'student' as const },
        'dbpia.co.kr 연결',
        'dbpia.co.kr',
        'https://dbpia.co.kr 에서만 써요 · Labre도 못 봐요',
      ],
      [{ site: 'everytime' }, '계정 연결', '', '휴대폰에서 암호화돼 Labre도 못 봐요'],
    ] as const;
    for (const [input, title, subtitle, lockNote] of rows) {
      const v = active(input);
      expect([v.title, v.subtitle, v.lockNote], input.site).toEqual([title, subtitle, lockNote]);
      expect(v.description).toBeNull();
      expect(v.passwordOnly).toBe(false);
      expect(v.forgotUrl).toBeNull();
    }
    expect(active({ site: 'hanyang' }).iconSite).toBe('hanyang');
    expect(active({ site: 'custom', origin: 'https://dbpia.co.kr' }).iconSite).toBe('custom');
    expect(active({ site: 'everytime' }).iconSite).toBe('custom');
  });

  it('fix_password 문구: 새 비밀번호 머리, 힌트가 있으면 부제에 붙고 단추는 바꾸고 이어 하기', () => {
    const noHint = active({ site: 'hanyang', variant: 'fix_password' });
    expect(noHint.title).toBe('한양대 계정 새 비밀번호');
    expect(noHint.subtitle).toBe('hanyang.ac.kr');
    expect(noHint.connectLabel).toBe('바꾸고 이어 하기');
    expect(noHint.passwordOnly).toBe(true);
    expect(noHint.description).toBeNull();
    const hinted = active({ site: 'naver', variant: 'fix_password', hint: 'ab••••yz' });
    expect(hinted.title).toBe('네이버 새 비밀번호');
    expect(hinted.subtitle).toBe('naver.com · ab••••yz');
    expect(active({ site: 'naver', variant: 'fix_password', hint: '  ' }).subtitle).toBe(
      'naver.com',
    );
    // 사이트가 공식 '잊었어요' 주소를 가지지 않으면 단추를 두지 않는다
    expect(hinted.forgotUrl).toBeNull();
    const saving = active({ site: 'hanyang', variant: 'fix_password', saving: true });
    expect(saving.connectLabel).toBe('넣는 중…');
  });

  it('fix_item은 머리 아래 설명 한 줄을 더하고 나머지는 connect와 같다', () => {
    const fix = active({ site: 'hanyang', variant: 'fix_item' });
    const plain = active({ site: 'hanyang' });
    expect(fix.description).toBe(
      '지금 저장된 계정으로는 자동 로그인할 수 없어요. 다시 넣어 주세요.',
    );
    expect({ ...fix, description: null }).toEqual(plain);
  });

  it('접힘 한 줄 글: 연결됨은 사이트 이름, 나머지는 지금 글 그대로', () => {
    const done = (site: string, origin?: string) =>
      schoolLoginCardView({ ...base, site, origin, state: 'done' });
    expect(done('hanyang')).toMatchObject({
      title: '한양대 계정 연결됨',
      action: '연결된 계정 보기 ›',
    });
    expect(done('naver')).toMatchObject({ title: '네이버 연결됨' });
    expect(done('custom', 'https://www.dbpia.co.kr')).toMatchObject({
      title: 'dbpia.co.kr 연결됨',
    });
    expect(done('everytime')).toMatchObject({ title: '계정 연결됨' });
    const line = (state: 'dismissed' | 'expired' | 'superseded') => {
      const v = schoolLoginCardView({ ...base, site: 'naver', state });
      return v.collapsed && v.state !== 'done' ? v.line : null;
    };
    expect(line('dismissed')).toBe('나중에 연결하기로 했어요.');
    expect(line('expired')).toBe('연결 시간이 지났어요. 로그인 연결을 이어서 다시 만들어 볼게요.');
    expect(line('superseded')).toBe('아래 새 카드에서 연결해 주세요.');
  });

  it('직접 넣은 주소의 도메인 표시는 앞의 www.를 뗀다', () => {
    expect(displayDomain('https://www.dbpia.co.kr')).toBe('dbpia.co.kr');
    expect(displayDomain('https://dbpia.co.kr')).toBe('dbpia.co.kr');
    expect(displayDomain('https://sub.www.example.com:8443')).toBe('sub.www.example.com:8443');
    const v = active({ site: 'custom', origin: 'https://www.dbpia.co.kr' });
    expect(v.title).toBe('dbpia.co.kr 연결');
    expect(v.subtitle).toBe('dbpia.co.kr');
    expect(v.iconLabel).toBe('dbpia.co.kr');
    // 보안 줄은 비밀번호가 가는 실제 origin을 그대로 밝힌다
    expect(v.lockNote).toBe('https://www.dbpia.co.kr 에서만 써요 · Labre도 못 봐요');
  });
});

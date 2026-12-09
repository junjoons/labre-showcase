import { describe, expect, it, vi } from 'vitest';
import {
  schoolLoginCardRef,
  schoolLoginCardSchema,
  schoolLoginResultRef,
  type SchoolLoginCard,
} from '../../../../../packages/shared/src/schema/school-login-card';
import {
  schoolLoginCardBody,
  schoolLoginResultBody,
} from '../../../../../packages/shared/src/templates/school-login';
import type { MessageRow } from '../../data/supabase/chatTypes';
import { accountCallMessage, callAccountCard, type AccountCallDeps } from './accountCall';
import { buildLive } from './liveModel';

const NOW = Date.parse('2026-12-09T03:00:00Z');
const NEW_ID = '<가림:uuid-8>';
const OLD_ID = '<가림:uuid-7>';
const HOUR = 3_600_000;

const iso = (ms: number) => new Date(ms).toISOString();

function cardRow(
  id: string,
  cardId: string,
  card: Partial<SchoolLoginCard> & { site: SchoolLoginCard['site'] },
  at = NOW - HOUR,
): MessageRow {
  return {
    id,
    direction: 'out',
    body: schoolLoginCardBody(card.site),
    card_ref: schoolLoginCardRef(cardId),
    card: { type: 'school_login', card_id: cardId, expires_at: iso(NOW + HOUR), ...card },
    created_at: iso(at),
  };
}

function resultRow(id: string, cardId: string, result: 'saved' | 'cancelled'): MessageRow {
  return {
    id,
    direction: 'in',
    body: schoolLoginResultBody(result),
    card_ref: schoolLoginResultRef(cardId),
    card: { type: 'school_login_result', card_id: cardId, result },
    created_at: iso(NOW - HOUR / 2),
  };
}

function setup(messages: MessageRow[] = [], connected: string[] = [], fail?: Error) {
  const posted: { card: SchoolLoginCard; body: string }[] = [];
  const post = vi.fn(async (card: SchoolLoginCard, body: string) => {
    if (fail) throw fail;
    posted.push({ card, body });
  });
  const deps: AccountCallDeps = {
    items: buildLive({ messages, tasks: [], approvals: [] }, NOW),
    connected,
    post,
    now: () => NOW,
    newId: () => NEW_ID,
  };
  return { deps, posted, post };
}

describe('callAccountCard', () => {
  it('(가) 목록 사이트는 by student 카드 하나, 고정 글 body, origin 없음, 24시간 만료', async () => {
    const { deps, posted } = setup();
    const r = await callAccountCard({ kind: 'site', site: 'naver' }, deps);
    expect(r).toEqual({ ok: true, cardId: NEW_ID, reused: false });
    expect(posted).toHaveLength(1);
    const { card, body } = posted[0]!;
    expect(body).toBe(schoolLoginCardBody('naver'));
    expect(card).toEqual({
      type: 'school_login',
      site: 'naver',
      card_id: NEW_ID,
      expires_at: iso(NOW + 24 * HOUR),
      variant: 'connect',
      by: 'student',
    });
    expect('origin' in card).toBe(false);
    expect(schoolLoginCardRef(card.card_id)).toBe(`school_login:${NEW_ID}`);
  });

  it('(나) custom은 검사를 거친 origin을 싣고 body에 주소·도메인이 없다', async () => {
    const { deps, posted } = setup();
    const r = await callAccountCard(
      { kind: 'custom', origin: 'https://lms.example-uni.ac.kr' },
      deps,
    );
    expect(r).toEqual({ ok: true, cardId: NEW_ID, reused: false });
    const { card, body } = posted[0]!;
    expect(card.site).toBe('custom');
    expect(card.origin).toBe('https://lms.example-uni.ac.kr');
    expect(card.by).toBe('student');
    expect(body).toBe('계정 연결 카드');
    expect(body).not.toMatch(/https?:|example|\.ac\.kr|lms/i);
  });

  it.each([
    'http://lms.example-uni.ac.kr',
    'https://user:<가림:이메일>',
    'https://lms.example-uni.ac.kr@evil.example',
    'https://<가림:ip>',
    'https://<가림:ip>:8443',
    'https://localhost',
    'https://printer.local',
    'https://lms.example-uni.ac.kr/login',
    'https://lms.example-uni.ac.kr/',
    'https://LMS.example-uni.ac.kr',
    'lms.example-uni.ac.kr',
    'https://lms.example-uni.ac.kr:443',
    'https://lms.ex\\ample.com',
    'javascript:alert(1)',
    '',
  ])('(다) custom %s는 거절하고 쓰지 않는다', async (origin) => {
    const { deps, post } = setup();
    const r = await callAccountCard({ kind: 'custom', origin }, deps);
    expect(r).toEqual({ ok: false, code: 'invalid_target' });
    expect(post).not.toHaveBeenCalled();
  });

  it('(라) custom이 목록 사이트 origin과 같으면 목록 키 카드로 바뀐다', async () => {
    const { deps, posted } = setup();
    await callAccountCard({ kind: 'custom', origin: 'https://nid.naver.com' }, deps);
    expect(posted[0]!.card.site).toBe('naver');
    expect(posted[0]!.card.origin).toBeUndefined();
    expect(posted[0]!.body).toBe(schoolLoginCardBody('naver'));
  });

  it.each([
    { kind: 'site', site: 'custom' },
    { kind: 'site', site: 'evil' },
    { kind: 'site', site: '__proto__' },
    { kind: 'site', site: 'https://nid.naver.com' },
    { kind: 'site' },
    { kind: 'custom' },
    { kind: 'custom', origin: 42 },
    { kind: 'other', site: 'naver' },
    'naver',
    null,
  ])('(마) 목록 밖 site·임의 값 %j는 거절', async (target) => {
    const { deps, post } = setup();
    const r = await callAccountCard(target as never, deps);
    expect(r).toEqual({ ok: false, code: 'invalid_target' });
    expect(post).not.toHaveBeenCalled();
  });

  it('(바) 같은 사이트의 열린 카드가 있으면 새 행 없이 그 카드 id', async () => {
    const { deps, post } = setup([cardRow('m1', OLD_ID, { site: 'naver' })]);
    const r = await callAccountCard({ kind: 'site', site: 'naver' }, deps);
    expect(r).toEqual({ ok: true, cardId: OLD_ID, reused: true });
    expect(post).not.toHaveBeenCalled();
  });

  it('(바) 같은 origin의 열린 custom 카드가 있으면 새 행 없이 그 카드 id', async () => {
    const origin = 'https://lms.example-uni.ac.kr';
    const { deps, post } = setup([cardRow('m1', OLD_ID, { site: 'custom', origin })]);
    const r = await callAccountCard({ kind: 'custom', origin }, deps);
    expect(r).toEqual({ ok: true, cardId: OLD_ID, reused: true });
    expect(post).not.toHaveBeenCalled();
  });

  it('(바) 다른 사이트·다른 origin의 열린 카드는 막지 않는다', async () => {
    const { deps, posted } = setup([
      cardRow('m1', OLD_ID, { site: 'custom', origin: 'https://lms.example-uni.ac.kr' }),
    ]);
    await callAccountCard({ kind: 'custom', origin: 'https://www.example-uni.ac.kr' }, deps);
    await callAccountCard({ kind: 'site', site: 'google' }, deps);
    expect(posted).toHaveLength(2);
  });

  it('(바) 만료된 카드나 결과 행이 있는 카드면 새 카드를 만든다', async () => {
    const expired = setup([
      cardRow('m1', OLD_ID, { site: 'naver', expires_at: iso(NOW - 1) }, NOW - 25 * HOUR),
    ]);
    expect(await callAccountCard({ kind: 'site', site: 'naver' }, expired.deps)).toEqual({
      ok: true,
      cardId: NEW_ID,
      reused: false,
    });
    expect(expired.posted).toHaveLength(1);
    for (const result of ['saved', 'cancelled'] as const) {
      const closed = setup([
        cardRow('m1', OLD_ID, { site: 'google' }),
        resultRow('m2', OLD_ID, result),
      ]);
      const r = await callAccountCard({ kind: 'site', site: 'google' }, closed.deps);
      expect(r).toEqual({ ok: true, cardId: NEW_ID, reused: false });
      expect(closed.posted).toHaveLength(1);
    }
  });

  it('(사) 이미 연결된 사이트·주소는 거절하고 쓰지 않는다', async () => {
    const origin = 'https://lms.example-uni.ac.kr';
    const { deps, post } = setup([], ['hanyang', 'naver', origin]);
    for (const target of [
      { kind: 'site', site: 'hanyang' },
      { kind: 'site', site: 'naver' },
      { kind: 'custom', origin: 'https://nid.naver.com' },
      { kind: 'custom', origin },
    ] as const) {
      expect(await callAccountCard(target, deps)).toEqual({
        ok: false,
        code: 'already_connected',
      });
    }
    expect(post).not.toHaveBeenCalled();
  });

  it('(아) 올리는 카드 JSON은 shared 스키마를 그대로 통과한다', async () => {
    const { deps, posted } = setup();
    await callAccountCard({ kind: 'site', site: 'hanyang' }, deps);
    await callAccountCard({ kind: 'custom', origin: 'https://lms.example-uni.ac.kr' }, deps);
    for (const { card } of posted) {
      const json = JSON.parse(JSON.stringify(card));
      expect(schoolLoginCardSchema.parse(json)).toEqual(json);
    }
  });

  it('카드 id 만들기가 uuid가 아니면 스키마에서 걸려 쓰지 않는다', async () => {
    const { deps, post } = setup();
    const r = await callAccountCard({ kind: 'site', site: 'naver' }, { ...deps, newId: () => 'x' });
    expect(r).toEqual({ ok: false, code: 'invalid_target' });
    expect(post).not.toHaveBeenCalled();
  });

  it.each([
    ['권한', Object.assign(new Error('supabase 403: messages'), { status: 403 })],
    ['네트워크', new TypeError('Network request failed')],
  ])('(자) 제공자 오류(%s)면 ok false, 오류 글을 싣지 않는다', async (_name, err) => {
    const { deps } = setup([], [], err);
    const r = await callAccountCard({ kind: 'site', site: 'naver' }, deps);
    expect(r).toEqual({ ok: false, code: 'write_failed' });
  });
});

describe('accountCallMessage', () => {
  it('문구는 코드로만 고르고 비어 있지 않다', () => {
    for (const code of ['invalid_target', 'already_connected', 'write_failed'] as const) {
      expect(accountCallMessage(code).length).toBeGreaterThan(0);
    }
    expect(accountCallMessage('invalid_target')).not.toBe(accountCallMessage('write_failed'));
  });
});

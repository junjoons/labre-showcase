import { describe, expect, it } from 'vitest';
import { buildLive, isTyping } from '../features/chat/liveModel';
import { readQaChatFixture } from '../features/chat/qaChatFixture';
import { WEEKLY_LIMIT_USD, usageView } from '../features/settings/sections/usage';
import { readQaSheet, readQaSignedOut, readQaUsage } from './qaScenes';

const args = (m: Record<string, unknown>) => (k: string) => m[k];

describe('QA 장면 launch arg(D-257)', () => {
  it('-qaUsage 0|37|100|unknown 은 사용량 카드의 네 상태가 된다', () => {
    const pct = (v: string) => {
      const view = usageView(readQaUsage(args({ qaUsage: v })));
      return view.state === 'ready' ? view.percent : view.state;
    };
    expect(pct('0')).toBe(0);
    expect(pct('37')).toBe(37);
    expect(pct('100')).toBe(100);
    expect(pct('unknown')).toBe('unknown');
    const head = (v: string) => {
      const view = usageView(readQaUsage(args({ qaUsage: v })));
      return view.state === 'ready' ? [view.headline, view.note] : view.state;
    };
    expect(head('0')).toEqual(['이번 주 아직 안 썼어요', '월요일 0시에 다시 열려요']);
    expect(head('37')).toEqual(['63% 남았어요', '월요일 0시에 다시 열려요']);
    expect(head('100')).toEqual(['이번 주는 다 썼어요', '월요일 0시에 다시 열려요']);
    expect(readQaUsage(args({ qaUsage: 'unknown' }))).toBeNull();
  });

  it('-qaUsage 숫자는 0~100 안에서만 받고, 없거나 이상하면 목 기본값(undefined)', () => {
    expect(readQaUsage(args({}))).toBeUndefined();
    expect(readQaUsage(args({ qaUsage: 'abc' }))).toBeUndefined();
    expect(readQaUsage(args({ qaUsage: '-5' }))).toBeUndefined();
    expect(readQaUsage(args({ qaUsage: '101' }))).toBeUndefined();
    const u = readQaUsage(args({ qaUsage: 37 }));
    expect(u?.totalUsd).toBeLessThanOrEqual(WEEKLY_LIMIT_USD);
  });

  it('-qaSignedOut 1 만 로그아웃 상태로 연다', () => {
    expect(readQaSignedOut(args({ qaSignedOut: '1' }))).toBe(true);
    expect(readQaSignedOut(args({ qaSignedOut: 1 }))).toBe(true);
    expect(readQaSignedOut(args({ qaSignedOut: '0' }))).toBe(false);
    expect(readQaSignedOut(args({}))).toBe(false);
  });

  it('-qaChatFixture empty|emptytyping 은 빈 대화를 입력 중 점 없이·있게 연다', () => {
    const empty = readQaChatFixture(args({ qaChatFixture: 'empty' }));
    const typing = readQaChatFixture(args({ qaChatFixture: 'emptytyping' }));
    expect(empty && buildLive(empty)).toEqual([]);
    expect(typing && buildLive(typing)).toEqual([]);
    expect(empty && isTyping(empty, Date.now())).toBe(false);
    expect(typing && isTyping(typing, Date.now())).toBe(true);
  });

  it('-qaSheet erase|demo 만 시트를 연다', () => {
    expect(readQaSheet(args({ qaSheet: 'erase' }))).toBe('erase');
    expect(readQaSheet(args({ qaSheet: 'demo' }))).toBe('demo');
    expect(readQaSheet(args({ qaSheet: 'vault' }))).toBeNull();
    expect(readQaSheet(args({}))).toBeNull();
  });
});

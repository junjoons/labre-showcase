import { describe, expect, it } from 'vitest';
import { classifyReminderReply } from '../../../../../../packages/shared/src/templates/reminder-accept';
import {
  OFFER_ACCEPT_TEXT,
  OFFER_DECLINE_TEXT,
  OFFER_HINT_TEXT,
  offerHeaderLabel,
  offerView,
} from './offerCardModel';

const NOW = Date.parse('2026-12-08T01:00:00Z');
const FUTURE = '2026-12-08T01:30:00Z';
const PAST = '2026-12-08T00:59:59Z';

describe('offerView(D-492)', () => {
  it('정상 offer(create)는 ref·op·expiresAtMs·done만 돌려주고 routine·user_id 등 알 수 없는 칸은 읽지 않는다', () => {
    const view = offerView(
      {
        model_text: '{{when:oab23c}}에 알려 드릴까요?',
        offer: {
          id: '11111111-1111-4111-8111-111111111111',
          ref: 'oab23c',
          user_id: 'secret-user-id',
          op: 'create',
          expires_at: FUTURE,
          routine: { title: '비밀 루틴', trigger_type: 'once', action: { type: 'notify' } },
          extra_field: 'ignored',
        },
      },
      NOW,
    );
    expect(view).toEqual({
      ref: 'oab23c',
      op: 'create',
      expiresAtMs: Date.parse(FUTURE),
      done: false,
    });
    expect(Object.keys(view!)).toEqual(['ref', 'op', 'expiresAtMs', 'done']);
  });

  it('op가 없으면 create로 읽고, update·pause·cancel은 그대로 돌려준다', () => {
    expect(offerView({ offer: { ref: 'o23456', expires_at: FUTURE } }, NOW)).toEqual({
      ref: 'o23456',
      op: 'create',
      expiresAtMs: Date.parse(FUTURE),
      done: false,
    });
    for (const op of ['update', 'pause', 'cancel'] as const) {
      expect(offerView({ offer: { ref: 'o23456', op, expires_at: FUTURE } }, NOW)?.op).toBe(op);
    }
    expect(
      offerView({ offer: { ref: 'o23456', op: 'delete', expires_at: FUTURE } }, NOW),
    ).toBeNull();
    expect(offerView({ offer: { ref: 'o23456', op: 1, expires_at: FUTURE } }, NOW)).toBeNull();
  });

  it('done_at이 있거나 만료 시각 이상이면 done은 true', () => {
    expect(
      offerView(
        { offer: { ref: 'oab23c', expires_at: FUTURE, done_at: '2026-12-08T01:05:00Z' } },
        NOW,
      )?.done,
    ).toBe(true);
    expect(offerView({ offer: { ref: 'oab23c', expires_at: PAST } }, NOW)?.done).toBe(true);
    expect(
      offerView({ offer: { ref: 'oab23c', expires_at: '2026-12-08T01:00:00Z' } }, NOW)?.done,
    ).toBe(true);
  });

  it('ref 모양이 틀리면 null', () => {
    for (const ref of [
      '',
      'r12345',
      'o12345', // 1은 2~7 밖
      'o02345', // 0은 2~7 밖
      'o82345', // 8은 2~7 밖
      'oABC23', // 대문자
      'oab23', // 4자
      'oab23cd', // 6자
      12345,
      null,
      undefined,
    ]) {
      expect(offerView({ offer: { ref, expires_at: FUTURE } }, NOW)).toBeNull();
    }
  });

  it('expires_at이 없거나 깨지면 null', () => {
    for (const expires_at of [
      undefined,
      null,
      '',
      '내일',
      '2026-12-08',
      '2026-12-08T01:30:00',
      '2026-99-99T99:99:99Z',
      1733621400000,
    ]) {
      expect(offerView({ offer: { ref: 'oab23c', expires_at } }, NOW)).toBeNull();
    }
  });

  it('Postgres 마이크로초와 오프셋이 붙은 ISO도 읽는다', () => {
    const view = offerView(
      { offer: { ref: 'oab23c', expires_at: '2026-12-08T01:30:00.500000+00:00' } },
      NOW,
    );
    expect(view?.expiresAtMs).toBe(Date.parse('2026-12-08T01:30:00Z') + 500);
  });

  it('card나 offer가 객체가 아니면 null', () => {
    for (const bad of [null, undefined, 'offer', 42, true, []]) {
      expect(offerView(bad, NOW)).toBeNull();
      expect(offerView({ offer: bad }, NOW)).toBeNull();
    }
  });
});

describe('제안 카드 문구와 보내는 글(D-492)', () => {
  it('op별 윗줄 이름과 안내 한 줄이 고정 문구다', () => {
    expect(offerHeaderLabel('create')).toBe('알림 제안');
    expect(offerHeaderLabel('update')).toBe('알림 바꾸기 제안');
    expect(offerHeaderLabel('pause')).toBe('알림 끄기 제안');
    expect(offerHeaderLabel('cancel')).toBe('알림 없애기 제안');
    expect(OFFER_HINT_TEXT).toBe('다른 시각은 입력창에 말로 알려 주세요.');
  });

  it('보내는 글이 정확히 좋아요·아니요이고 shared reminder-accept가 accept·decline으로 읽는다', () => {
    expect(OFFER_ACCEPT_TEXT).toBe('좋아요');
    expect(OFFER_DECLINE_TEXT).toBe('아니요');
    expect(classifyReminderReply(OFFER_ACCEPT_TEXT)).toBe('accept');
    expect(classifyReminderReply(OFFER_DECLINE_TEXT)).toBe('decline');
  });
});

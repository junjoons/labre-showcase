import { describe, expect, it } from 'vitest';
import { ORIGINS } from './origin';
import { FACT_SLOTS, checkFact, lookupSlot } from './registry';

const SLOT_RE = /^[a-z_]+(\.[a-z_]+)*$/;
const TTLS = ['none', 'end_of_semester', 'end_of_week', 'end_of_today', 'date'];

describe('FACT_SLOTS', () => {
  it('처음 칸 6개', () => {
    expect(FACT_SLOTS.map((s) => s.slot).sort()).toEqual(
      [
        'channel.pref',
        'contact.professor_email',
        'course.alias',
        'deadline.student',
        'reminder.time_pref',
        'school.hanyang.affiliation',
      ].sort(),
    );
  });

  it('slot 이름은 중복 없고 017 check 모양에 64자 이하', () => {
    const names = FACT_SLOTS.map((s) => s.slot);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) {
      expect(name).toMatch(SLOT_RE);
      expect(name.length).toBeLessThanOrEqual(64);
    }
  });

  it('모든 항목이 valueSchema·allowedOrigins·ttl·plain·storage를 갖는다', () => {
    for (const s of FACT_SLOTS) {
      expect(typeof s.valueSchema.safeParse).toBe('function');
      expect(s.allowedOrigins.length).toBeGreaterThan(0);
      for (const o of s.allowedOrigins) expect(ORIGINS).toContain(o);
      expect(TTLS).toContain(s.ttl);
      expect(s.plain.trim().length).toBeGreaterThan(0);
      expect(s.plain).not.toContain('\n');
      expect(['memories', 'user_items']).toContain(s.storage);
      expect(typeof s.actionTarget).toBe('boolean');
    }
  });

  it('sensitivity·autoSave 키가 없다', () => {
    for (const s of FACT_SLOTS) {
      expect(s).not.toHaveProperty('sensitivity');
      expect(s).not.toHaveProperty('autoSave');
    }
  });

  it('actionTarget 칸은 student_said·card_pick만(external·model_inferred·code_computed 없음)', () => {
    const targets = FACT_SLOTS.filter((s) => s.actionTarget).map((s) => s.slot);
    expect(targets.sort()).toEqual(['contact.professor_email', 'school.hanyang.affiliation']);
    for (const s of FACT_SLOTS.filter((x) => x.actionTarget)) {
      expect([...s.allowedOrigins].sort()).toEqual(['card_pick', 'student_said']);
    }
  });

  it('user_items 칸에는 model_inferred가 없다(external은 마감 칸만, D-505)', () => {
    for (const s of FACT_SLOTS.filter((x) => x.storage === 'user_items')) {
      expect(s.allowedOrigins).not.toContain('model_inferred');
      expect(s.allowedOrigins.includes('external')).toBe(s.slot === 'deadline.student');
    }
  });

  it('external은 externalShape가 있는 칸에만, 지금은 deadline.student·reminder.time_pref뿐', () => {
    for (const s of FACT_SLOTS) {
      expect(s.allowedOrigins.includes('external')).toBe(s.externalShape !== undefined);
    }
    expect(FACT_SLOTS.filter((s) => s.externalShape).map((s) => s.slot)).toEqual([
      'deadline.student',
      'reminder.time_pref',
    ]);
  });

  it('칸별 출처·저장 자리·만료', () => {
    const pick = (slot: string) => lookupSlot(slot)!;
    expect(pick('school.hanyang.affiliation')).toMatchObject({ storage: 'memories', ttl: 'none' });
    expect([...pick('school.hanyang.affiliation').allowedOrigins].sort()).toEqual([
      'card_pick',
      'student_said',
    ]);
    expect(pick('deadline.student')).toMatchObject({ storage: 'user_items', ttl: 'date' });
    expect([...pick('deadline.student').allowedOrigins].sort()).toEqual([
      'card_pick',
      'code_computed',
      'external',
      'student_said',
    ]);
    // 마감 칸 external은 행동 대상이 아니다(D-505)
    expect(pick('deadline.student').actionTarget).toBe(false);
    expect(pick('reminder.time_pref')).toMatchObject({
      storage: 'memories',
      ttl: 'end_of_semester',
    });
    expect([...pick('reminder.time_pref').allowedOrigins].sort()).toEqual([
      'card_pick',
      'code_computed',
      'external',
      'model_inferred',
      'student_said',
    ]);
    expect(pick('contact.professor_email')).toMatchObject({
      storage: 'memories',
      ttl: 'end_of_semester',
    });
    expect([...pick('contact.professor_email').allowedOrigins].sort()).toEqual([
      'card_pick',
      'student_said',
    ]);
    expect(pick('course.alias')).toMatchObject({ storage: 'memories', ttl: 'end_of_semester' });
    expect([...pick('course.alias').allowedOrigins].sort()).toEqual([
      'card_pick',
      'code_computed',
      'model_inferred',
      'student_said',
    ]);
    expect(pick('channel.pref')).toMatchObject({ storage: 'memories', ttl: 'none' });
    expect([...pick('channel.pref').allowedOrigins].sort()).toEqual([
      'card_pick',
      'code_computed',
      'model_inferred',
      'student_said',
    ]);
  });
});

describe('lookupSlot', () => {
  it('있는 칸은 항목, 사전 밖은 undefined', () => {
    expect(lookupSlot('channel.pref')?.slot).toBe('channel.pref');
    expect(lookupSlot('health.condition')).toBeUndefined();
    expect(lookupSlot('')).toBeUndefined();
    expect(lookupSlot('constructor')).toBeUndefined();
    expect(lookupSlot('__proto__')).toBeUndefined();
  });
});

describe('checkFact', () => {
  it('맞는 값·출처는 ok', () => {
    expect(
      checkFact(
        'school.hanyang.affiliation',
        { department: '컴퓨터소프트웨어학부' },
        'student_said',
      ),
    ).toEqual({ ok: true });
    expect(
      checkFact('school.hanyang.affiliation', { department: '소속B' }, 'card_pick'),
    ).toEqual({ ok: true });
    expect(
      checkFact(
        'deadline.student',
        { title: '과제 1', course: '알고리즘', due_at: '2026-12-10T23:59:00+09:00' },
        'student_said',
      ),
    ).toEqual({ ok: true });
    expect(
      checkFact(
        'deadline.student',
        { title: '과제 1', due_at: '2026-12-10T00:00:00Z', due_time_unknown: true },
        'student_said',
      ),
    ).toEqual({ ok: true });
    expect(
      checkFact(
        'reminder.time_pref',
        { habit: true, phrase: '알림은 늘 저녁 먹고', time: '19:30' },
        'code_computed',
      ),
    ).toEqual({ ok: true });
    expect(
      checkFact(
        'contact.professor_email',
        { course: '알고리즘', email: '<가림:이메일>' },
        'student_said',
      ),
    ).toEqual({ ok: true });
    expect(
      checkFact('course.alias', { alias: '알공', course: '알고리즘' }, 'student_said'),
    ).toEqual({ ok: true });
    expect(checkFact('channel.pref', { channel: 'push' }, 'card_pick')).toEqual({ ok: true });
  });

  it('사전 밖 칸은 unknown_slot', () => {
    expect(checkFact('health.condition', { a: 1 }, 'student_said')).toEqual({
      ok: false,
      reason: 'unknown_slot',
    });
  });

  it('허용되지 않은 출처는 origin_not_allowed', () => {
    const notAllowed = { ok: false, reason: 'origin_not_allowed' };
    for (const s of FACT_SLOTS) {
      if (s.actionTarget) {
        for (const o of ['external', 'model_inferred', 'code_computed'] as const) {
          expect(checkFact(s.slot, {}, o)).toEqual(notAllowed);
        }
      }
      if (s.externalShape === undefined)
        expect(checkFact(s.slot, {}, 'external')).toEqual(notAllowed);
      if (s.storage === 'user_items') {
        expect(checkFact(s.slot, {}, 'model_inferred')).toEqual(notAllowed);
      }
    }
    expect(checkFact('channel.pref', { channel: 'push' }, 'external')).toEqual(notAllowed);
    expect(
      checkFact(
        'contact.professor_email',
        { course: 'a', email: '<가림:이메일>' },
        'model_inferred',
      ),
    ).toEqual(notAllowed);
  });

  it('덜 엄격한 칸은 model_inferred·code_computed도 받는다', () => {
    expect(checkFact('channel.pref', { channel: 'push' }, 'model_inferred')).toEqual({ ok: true });
    expect(checkFact('channel.pref', { channel: 'push' }, 'code_computed')).toEqual({ ok: true });
    expect(
      checkFact('course.alias', { alias: '알공', course: '알고리즘' }, 'model_inferred'),
    ).toEqual({ ok: true });
  });

  it('external은 구조 값 모양이 맞을 때만(reminder.time_pref)', () => {
    const v = { habit: true, phrase: '늘 점심쯤', time: '12:00' };
    expect(checkFact('reminder.time_pref', v, 'external')).toEqual({ ok: true });
    expect(checkFact('reminder.time_pref', { ...v, phrase: '가'.repeat(31) }, 'external')).toEqual({
      ok: false,
      reason: 'bad_value',
    });
  });

  it('마감 칸 external은 값 모양이 맞을 때만(D-505)', () => {
    const v = { title: '기말시험', due_at: '2026-12-10T07:00:00.000Z' };
    expect(checkFact('deadline.student', v, 'external')).toEqual({ ok: true });
    expect(checkFact('deadline.student', { ...v, due_at: '내일' }, 'external')).toEqual({
      ok: false,
      reason: 'bad_value',
    });
    expect(checkFact('deadline.student', v, 'model_inferred')).toEqual({
      ok: false,
      reason: 'origin_not_allowed',
    });
  });

  it('reminder.time_pref는 habit이 없거나 false면 bad_value', () => {
    const bad = { ok: false, reason: 'bad_value' };
    expect(
      checkFact('reminder.time_pref', { phrase: '점심쯤', time: '12:00' }, 'student_said'),
    ).toEqual(bad);
    expect(
      checkFact(
        'reminder.time_pref',
        { habit: false, phrase: '점심쯤', time: '12:00' },
        'student_said',
      ),
    ).toEqual(bad);
    expect(
      checkFact(
        'reminder.time_pref',
        { habit: true, phrase: '늘 점심쯤', time: '12:00' },
        'student_said',
      ),
    ).toEqual({ ok: true });
    expect(lookupSlot('reminder.time_pref')!.plain).toContain('그 알림 하나');
  });

  it('모르는 출처 값도 origin_not_allowed', () => {
    expect(checkFact('channel.pref', { channel: 'push' }, 'admin' as never)).toEqual({
      ok: false,
      reason: 'origin_not_allowed',
    });
  });

  it('학번 문구에 숫자가 있으면 bad_value', () => {
    for (const department of ['컴퓨터 20학번', '소속B2', '소속B２']) {
      expect(checkFact('school.hanyang.affiliation', { department }, 'student_said')).toEqual({
        ok: false,
        reason: 'bad_value',
      });
    }
  });

  it('학번 문구 길이·공백 조건', () => {
    const check = (department: unknown) =>
      checkFact('school.hanyang.affiliation', { department }, 'student_said');
    expect(check('')).toEqual({ ok: false, reason: 'bad_value' });
    expect(check(' 소속B')).toEqual({ ok: false, reason: 'bad_value' });
    expect(check('소속B ')).toEqual({ ok: false, reason: 'bad_value' });
    expect(check('가'.repeat(41))).toEqual({ ok: false, reason: 'bad_value' });
    expect(check('가'.repeat(40))).toEqual({ ok: true });
    expect(check(5)).toEqual({ ok: false, reason: 'bad_value' });
  });

  it('값 모양이 틀리면 bad_value', () => {
    expect(checkFact('channel.pref', { channel: 'sms' }, 'student_said')).toEqual({
      ok: false,
      reason: 'bad_value',
    });
    expect(checkFact('channel.pref', { channel: 'push', extra: 1 }, 'student_said')).toEqual({
      ok: false,
      reason: 'bad_value',
    });
    expect(checkFact('channel.pref', 'push', 'student_said')).toEqual({
      ok: false,
      reason: 'bad_value',
    });
    expect(checkFact('channel.pref', null, 'student_said')).toEqual({
      ok: false,
      reason: 'bad_value',
    });
    expect(checkFact('deadline.student', { title: 'a', due_at: '내일' }, 'student_said')).toEqual({
      ok: false,
      reason: 'bad_value',
    });
    expect(
      checkFact(
        'reminder.time_pref',
        { habit: true, phrase: '아침', time: '25:00' },
        'student_said',
      ),
    ).toEqual({ ok: false, reason: 'bad_value' });
    expect(
      checkFact('contact.professor_email', { course: 'a', email: 'nope' }, 'student_said'),
    ).toEqual({ ok: false, reason: 'bad_value' });
  });

  it('값 오류 결과에 값이 들어 있지 않다', () => {
    const secret = '비밀문구20학번';
    const r = checkFact('school.hanyang.affiliation', { department: secret }, 'student_said');
    expect(r).toEqual({ ok: false, reason: 'bad_value' });
    expect(JSON.stringify(r)).not.toContain(secret);
    expect(Object.keys(r).sort()).toEqual(['ok', 'reason']);
    const r2 = checkFact(
      'contact.professor_email',
      { course: 'x', email: 'secret-not-an-email' },
      'student_said',
    );
    expect(JSON.stringify(r2)).not.toContain('secret-not-an-email');
  });
});

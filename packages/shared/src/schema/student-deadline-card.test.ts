import { describe, expect, it } from 'vitest';
import {
  STUDENT_DEADLINE_CARD_COURSE_MAX,
  STUDENT_DEADLINE_CARD_TITLE_MAX,
  parseStudentDeadlineRef,
  studentDeadlineCardRef,
  studentDeadlineCardSchema,
} from './index';

const VALID_ID = '11111111-1111-4111-8111-111111111111';
const DUE_UTC = '2026-12-03T14:59:00.000Z';
const DUE_KST = '2026-12-03T23:59:00+09:00';

describe('studentDeadlineCardSchema (D-494)', () => {
  const baseCard = {
    type: 'deadline_saved' as const,
    item_id: VALID_ID,
    title: '팀플 마감',
    course: '과목M',
    due_at: DUE_UTC,
    time_unknown: true,
  };

  it('정상 값을 받는다(UTC·KST 오프셋, time_unknown true/false)', () => {
    expect(studentDeadlineCardSchema.parse(baseCard)).toEqual(baseCard);
    const exact = {
      ...baseCard,
      due_at: DUE_KST,
      time_unknown: false,
    };
    expect(studentDeadlineCardSchema.parse(exact)).toEqual(exact);
  });

  it('course가 null이어도 받고 60자 경계를 지킨다', () => {
    expect(studentDeadlineCardSchema.parse({ ...baseCard, course: null })).toEqual({
      ...baseCard,
      course: null,
    });
    expect(
      studentDeadlineCardSchema.safeParse({
        ...baseCard,
        course: '과'.repeat(STUDENT_DEADLINE_CARD_COURSE_MAX),
      }).success,
    ).toBe(true);
    expect(
      studentDeadlineCardSchema.safeParse({
        ...baseCard,
        course: '과'.repeat(STUDENT_DEADLINE_CARD_COURSE_MAX + 1),
      }).success,
    ).toBe(false);
  });

  it('필드가 하나라도 빠지면 거절한다', () => {
    for (const key of ['type', 'item_id', 'title', 'course', 'due_at', 'time_unknown'] as const) {
      const missing = { ...baseCard };
      delete (missing as Record<string, unknown>)[key];
      expect(studentDeadlineCardSchema.safeParse(missing).success, key).toBe(false);
    }
  });

  it('due_at이 깨졌거나 오프셋 없는 시각이면 거절한다', () => {
    for (const badDue of [
      '',
      '목요일',
      '2026-12-03',
      '2026-12-03T14:59:00',
      '2026-13-40T99:99:00Z',
      'not-a-date',
    ]) {
      expect(
        studentDeadlineCardSchema.safeParse({ ...baseCard, due_at: badDue }).success,
        badDue,
      ).toBe(false);
    }
  });

  it('제목 길이 경계(1~60자)를 지킨다', () => {
    expect(studentDeadlineCardSchema.safeParse({ ...baseCard, title: '' }).success).toBe(false);
    expect(studentDeadlineCardSchema.safeParse({ ...baseCard, title: '가' }).success).toBe(true);
    expect(
      studentDeadlineCardSchema.safeParse({
        ...baseCard,
        title: '가'.repeat(STUDENT_DEADLINE_CARD_TITLE_MAX),
      }).success,
    ).toBe(true);
    expect(
      studentDeadlineCardSchema.safeParse({
        ...baseCard,
        title: '가'.repeat(STUDENT_DEADLINE_CARD_TITLE_MAX + 1),
      }).success,
    ).toBe(false);
  });

  it('strict: 모르는 칸·잘못된 type·빈 item_id·잘못된 time_unknown을 거절한다', () => {
    expect(studentDeadlineCardSchema.safeParse({ ...baseCard, extra: 'x' }).success).toBe(false);
    expect(
      studentDeadlineCardSchema.safeParse({ ...baseCard, type: 'routine_saved' }).success,
    ).toBe(false);
    expect(studentDeadlineCardSchema.safeParse({ ...baseCard, item_id: '' }).success).toBe(false);
    expect(studentDeadlineCardSchema.safeParse({ ...baseCard, time_unknown: 'true' }).success).toBe(
      false,
    );
  });
});

describe('studentDeadline card_ref 도우미 (D-494)', () => {
  it('카드 번호를 만들고 다시 읽는다', () => {
    const ref = studentDeadlineCardRef(VALID_ID);
    expect(ref).toBe(`deadline_saved:${VALID_ID}`);
    expect(parseStudentDeadlineRef(ref)).toBe(VALID_ID);
  });

  it('다른 접두어거나 비어 있으면 null을 돌려준다', () => {
    for (const bad of [
      null,
      undefined,
      '',
      'deadline_saved',
      'deadline_saved:',
      `deadline_saved:${VALID_ID}:extra`,
      `deadline_saved: ${VALID_ID}`,
      `school_login:${VALID_ID}`,
      VALID_ID,
    ]) {
      expect(parseStudentDeadlineRef(bad), String(bad)).toBeNull();
    }
  });
});

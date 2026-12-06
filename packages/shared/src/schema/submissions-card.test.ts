import { describe, expect, it } from 'vitest';
import {
  SUBMISSIONS_CARD_MAX,
  SUBMISSIONS_CARD_TITLE_MAX,
  parseSubmissions,
  submissionItemSchema,
  submissionsCardSchema,
  submissionsListSchema,
  type SubmissionItem,
} from './index';

const ID_1 = '11111111-1111-4111-8111-111111111111';
const DUE_UTC = '2026-12-03T14:59:00.000Z';
const DUE_KST = '2026-12-03T23:59:00+09:00';
const SUB_UTC = '2026-12-02T08:30:00.000Z';
const SUB_KST = '2026-12-02T17:30:00+09:00';

const makeItem = (over: Partial<SubmissionItem> = {}): SubmissionItem => ({
  item_id: ID_1,
  title: '음향 실습 보고서2',
  course: '디지털음향설계',
  due_at: DUE_UTC,
  submitted: true,
  submitted_at: SUB_UTC,
  ...over,
});

describe('submissions-card 스키마 (D-495)', () => {
  it('정상 값을 받는다(제출+시각, 제출+시각 null, 미제출+시각 null, 과목·마감 null, UTC·KST)', () => {
    const submittedWithTime = makeItem();
    const submittedKst = makeItem({ due_at: DUE_KST, submitted_at: SUB_KST });
    const submittedNoTime = makeItem({ submitted: true, submitted_at: null });
    const unsubmitted = makeItem({
      item_id: '22222222-2222-4222-8222-222222222222',
      course: null,
      due_at: null,
      submitted: false,
      submitted_at: null,
    });

    for (const row of [submittedWithTime, submittedKst, submittedNoTime, unsubmitted]) {
      expect(submissionItemSchema.parse(row)).toEqual(row);
    }
    expect(submissionsListSchema.parse([submittedWithTime, unsubmitted])).toEqual([
      submittedWithTime,
      unsubmitted,
    ]);
    expect(submissionsCardSchema.parse({ submissions: [submittedWithTime] })).toEqual({
      submissions: [submittedWithTime],
    });
  });

  it('항목 수 경계(1~8개): 0개·9개는 거절하고 1개·8개는 통과한다', () => {
    const many = (n: number) =>
      Array.from({ length: n }, (_, i) =>
        makeItem({ item_id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}` }),
      );

    expect(submissionsListSchema.safeParse(many(0)).success).toBe(false);
    expect(submissionsListSchema.safeParse(many(1)).success).toBe(true);
    expect(submissionsListSchema.safeParse(many(SUBMISSIONS_CARD_MAX)).success).toBe(true);
    expect(submissionsListSchema.safeParse(many(SUBMISSIONS_CARD_MAX + 1)).success).toBe(false);

    expect(parseSubmissions({ submissions: many(0) })).toBeNull();
    expect(parseSubmissions({ submissions: many(SUBMISSIONS_CARD_MAX) })).toHaveLength(
      SUBMISSIONS_CARD_MAX,
    );
    expect(parseSubmissions({ submissions: many(SUBMISSIONS_CARD_MAX + 1) })).toBeNull();
  });

  it('submitted가 false인데 submitted_at이 있으면 거절한다', () => {
    const bad = makeItem({ submitted: false, submitted_at: SUB_UTC });
    expect(submissionItemSchema.safeParse(bad).success).toBe(false);
    expect(submissionsListSchema.safeParse([bad]).success).toBe(false);
    expect(parseSubmissions({ submissions: [bad] })).toBeNull();
  });

  it('제목 길이 경계(1~60자)를 지킨다', () => {
    expect(submissionItemSchema.safeParse(makeItem({ title: '' })).success).toBe(false);
    expect(submissionItemSchema.safeParse(makeItem({ title: '가' })).success).toBe(true);
    expect(
      submissionItemSchema.safeParse(makeItem({ title: '가'.repeat(SUBMISSIONS_CARD_TITLE_MAX) }))
        .success,
    ).toBe(true);
    expect(
      submissionItemSchema.safeParse(
        makeItem({ title: '가'.repeat(SUBMISSIONS_CARD_TITLE_MAX + 1) }),
      ).success,
    ).toBe(false);
  });

  it('잘못된 시각·빈 item_id·빠진 칸·모르는 칸을 거절한다', () => {
    for (const badTs of ['', '2026-12-03', '2026-12-03T14:59:00', '어제']) {
      expect(submissionItemSchema.safeParse(makeItem({ due_at: badTs })).success, badTs).toBe(
        false,
      );
      expect(submissionItemSchema.safeParse(makeItem({ submitted_at: badTs })).success, badTs).toBe(
        false,
      );
    }
    expect(submissionItemSchema.safeParse(makeItem({ item_id: '' })).success).toBe(false);
    expect(submissionItemSchema.safeParse({ ...makeItem(), extra: true }).success).toBe(false);

    for (const key of [
      'item_id',
      'title',
      'course',
      'due_at',
      'submitted',
      'submitted_at',
    ] as const) {
      const missing = { ...makeItem() };
      delete (missing as Record<string, unknown>)[key];
      expect(submissionItemSchema.safeParse(missing).success, key).toBe(false);
    }
  });

  it('parseSubmissions는 기존 ModelTextCard 칸과 함께 있어도 읽고, 없거나 틀리면 null', () => {
    const list = [makeItem(), makeItem({ item_id: '2', submitted: false, submitted_at: null })];
    const card = {
      model_text: '{{item:dabcd|은}} {{status:dabcd}}예요',
      shown: ['id-1'],
      read: 'now',
      fetched_at: SUB_UTC,
      counts: { 과목F: '1/0/0' },
      offer: { ref: 'o12345' },
      submissions: list,
    };
    expect(parseSubmissions(card)).toEqual(list);

    for (const empty of [null, undefined, '', 123, [], {}, { model_text: '안녕' }]) {
      expect(parseSubmissions(empty)).toBeNull();
    }
  });
});

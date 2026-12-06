import { describe, expect, it } from 'vitest';
import type { SubmissionItem } from '../../../../../../packages/shared/src/schema/submissions-card';
import { SUBMISSIONS_CARD_HEADER, submissionsView } from './submissionsModel';

// 서울 2026-12-08(화) 10:00
const NOW = new Date('2026-12-08T01:00:00Z');

const item = (over: Partial<SubmissionItem> = {}): SubmissionItem => ({
  item_id: 'i1',
  title: '회로이론 과제 3',
  course: '회로이론',
  due_at: '2026-12-10T14:59:00Z',
  submitted: false,
  submitted_at: null,
  ...over,
});

describe('submissionsView(D-497)', () => {
  it('세 상태(submitted·overdue·pending 오늘/다른 날)와 요약 건수를 만든다', () => {
    const view = submissionsView(
      [
        item({
          item_id: 's1',
          title: '회로이론 과제 3',
          course: '회로이론',
          due_at: '2026-12-08T14:59:00Z',
          submitted: true,
          submitted_at: '2026-12-07T12:30:00Z', // 서울 12/7(월) 21:30
        }),
        item({
          item_id: 's2',
          title: '과목D 과제 2',
          course: '과목D',
          due_at: '2026-12-05T14:59:00Z', // 서울 12/5(토) 23:59 -> 지남
          submitted: false,
          submitted_at: null,
        }),
        item({
          item_id: 's3',
          title: '신호와시스템 퀴즈',
          course: '신호와시스템',
          due_at: '2026-12-08T14:59:00Z', // 서울 12/8(화) 23:59 -> 오늘
          submitted: false,
          submitted_at: null,
        }),
        item({
          item_id: 's4',
          title: '전자기학 보고서 2',
          course: '전자기학',
          due_at: '2026-12-10T14:59:00Z', // 서울 12/10(목) 23:59 -> 다른 날
          submitted: false,
          submitted_at: null,
        }),
      ],
      NOW,
    );

    expect(view.total).toBe(4);
    expect(view.submittedCount).toBe(1);
    expect(view.summary).toBe('4건 중 1건 제출');
    expect(view.rows).toEqual([
      {
        itemId: 's1',
        title: '회로이론 과제 3',
        course: '회로이론',
        status: 'submitted',
        detail: '12/7(월) 21:30 제출',
        sub: '회로이론 · 12/7(월) 21:30 제출',
        badge: { label: '제출 완료', tone: 'accent' },
      },
      {
        itemId: 's2',
        title: '과목D 과제 2',
        course: '과목D',
        status: 'overdue',
        detail: '12/5(토) 마감 지남',
        sub: '과목D · 12/5(토) 마감 지남',
        badge: { label: '미제출', tone: 'dday' },
      },
      {
        itemId: 's3',
        title: '신호와시스템 퀴즈',
        course: '신호와시스템',
        status: 'pending',
        detail: '오늘 23:59까지',
        sub: '신호와시스템 · 오늘 23:59까지',
        badge: { label: '미제출', tone: 'check' },
      },
      {
        itemId: 's4',
        title: '전자기학 보고서 2',
        course: '전자기학',
        status: 'pending',
        detail: '12/10(목) 23:59까지',
        sub: '전자기학 · 12/10(목) 23:59까지',
        badge: { label: '미제출', tone: 'check' },
      },
    ]);
  });

  it('요약 건수는 0건 제출·일부 제출·전부 제출을 정확히 센다', () => {
    const none = submissionsView([item({ item_id: 'a' }), item({ item_id: 'b' })], NOW);
    expect(none.summary).toBe('2건 중 0건 제출');

    const partial = submissionsView(
      [
        item({ item_id: 'a', submitted: true, submitted_at: '2026-12-07T10:00:00Z' }),
        item({ item_id: 'b' }),
        item({ item_id: 'c' }),
      ],
      NOW,
    );
    expect(partial.summary).toBe('3건 중 1건 제출');

    const all = submissionsView(
      [
        item({ item_id: 'a', submitted: true, submitted_at: null }),
        item({ item_id: 'b', submitted: true, submitted_at: '2026-12-07T10:00:00Z' }),
      ],
      NOW,
    );
    expect(all.summary).toBe('2건 중 2건 제출');
  });

  it('자정 경계(서울)에서 오늘/내일·지난 마감·제출 시각을 서울 날짜로 가른다', () => {
    // 서울 2026-12-08 23:59:59 (UTC 2026-12-08 14:59:59)
    const beforeMidnight = new Date('2026-12-08T14:59:59Z');
    // 서울 2026-12-09 00:00:00 (UTC 2026-12-08 15:00:00)
    const atMidnight = new Date('2026-12-08T15:00:00Z');

    // 마감 서울 12/9(수) 00:00 = UTC 12/8 15:00
    const midnightDue = item({
      item_id: 'm1',
      due_at: '2026-12-08T15:00:00Z',
      submitted: false,
    });
    // 마감 서울 12/8(화) 23:59 = UTC 12/8 14:59
    const lateDue = item({
      item_id: 'm2',
      due_at: '2026-12-08T14:59:00Z',
      submitted: false,
    });
    // 제출 서울 12/9(수) 00:05 = UTC 12/8 15:05 (+09:00 표기 포함)
    const midnightSub = item({
      item_id: 'm3',
      due_at: '2026-12-09T23:59:00+09:00',
      submitted: true,
      submitted_at: '2026-12-08T15:05:00Z',
    });

    const before = submissionsView([midnightDue, lateDue, midnightSub], beforeMidnight);
    // 서울 12/8 23:59:59 기준: 12/9 00:00은 내일(오늘 아님)
    expect(before.rows[0]).toMatchObject({ status: 'pending', detail: '12/9(수) 00:00까지' });
    // 서울 12/8 23:59는 59초 지남 -> overdue (같은 서울 날짜여도 시각이 지나면 마감 지남)
    expect(before.rows[1]).toMatchObject({ status: 'overdue', detail: '12/8(화) 마감 지남' });
    // 제출 시각은 서울 12/9(수) 00:05
    expect(before.rows[2]).toMatchObject({ status: 'submitted', detail: '12/9(수) 00:05 제출' });

    const after = submissionsView([midnightDue, lateDue], atMidnight);
    // 서울 12/9 00:00:00 기준: 12/9 00:00은 오늘이며 아직 마감 전(같음)
    expect(after.rows[0]).toMatchObject({ status: 'pending', detail: '오늘 00:00까지' });
    expect(after.rows[1]).toMatchObject({ status: 'overdue', detail: '12/8(화) 마감 지남' });

    // 1초 뒤(서울 12/9 00:00:01)에는 12/9 00:00 마감이 지남
    const oneSecAfter = submissionsView([midnightDue], new Date('2026-12-08T15:00:01Z'));
    expect(oneSecAfter.rows[0]).toMatchObject({ status: 'overdue', detail: '12/9(수) 마감 지남' });
  });

  it('due_at이 null인 미제출은 마감 줄 없이 pending 상태만 낸다', () => {
    const view = submissionsView(
      [
        item({ item_id: 'n1', course: '회로이론', due_at: null, submitted: false }),
        item({ item_id: 'n2', course: null, due_at: null, submitted: false }),
      ],
      NOW,
    );
    expect(view.rows[0]).toEqual({
      itemId: 'n1',
      title: '회로이론 과제 3',
      course: '회로이론',
      status: 'pending',
      detail: null,
      sub: '회로이론',
      badge: { label: '미제출', tone: 'check' },
    });
    expect(view.rows[1]).toEqual({
      itemId: 'n2',
      title: '회로이론 과제 3',
      course: null,
      status: 'pending',
      detail: null,
      sub: null,
      badge: { label: '미제출', tone: 'check' },
    });
  });

  it('submitted_at이 null인 제출 완료는 시각 줄 없이 제출 완료만 낸다', () => {
    const view = submissionsView(
      [
        item({
          item_id: 'c1',
          course: '회로이론',
          due_at: '2026-12-01T14:59:00Z', // 마감이 지났어도 제출 완료가 우선
          submitted: true,
          submitted_at: null,
        }),
        item({
          item_id: 'c2',
          course: '   ',
          due_at: null,
          submitted: true,
          submitted_at: null,
        }),
      ],
      NOW,
    );
    expect(view.summary).toBe('2건 중 2건 제출');
    expect(view.rows[0]).toEqual({
      itemId: 'c1',
      title: '회로이론 과제 3',
      course: '회로이론',
      status: 'submitted',
      detail: null,
      sub: '회로이론',
      badge: { label: '제출 완료', tone: 'accent' },
    });
    expect(view.rows[1]).toEqual({
      itemId: 'c2',
      title: '회로이론 과제 3',
      course: null,
      status: 'submitted',
      detail: null,
      sub: null,
      badge: { label: '제출 완료', tone: 'accent' },
    });
  });

  it('과목이 null이면 시각·마감 줄만 sub로 낸다', () => {
    const view = submissionsView(
      [
        item({
          item_id: 'k1',
          course: null,
          due_at: '2026-12-08T14:59:00Z',
          submitted: false,
        }),
      ],
      NOW,
    );
    expect(view.rows[0]?.sub).toBe('오늘 23:59까지');
  });

  it('카드 머리 문구는 제출 확인이다', () => {
    expect(SUBMISSIONS_CARD_HEADER).toBe('제출 확인');
  });
});

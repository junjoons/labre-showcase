import { describe, expect, it } from 'vitest';
import { toLectureItem, toLectureNotes, type LectureItemRow } from './lectureRows';

const row: LectureItemRow = {
  id: 'i1',
  recording_id: 'r1',
  kind: 'change',
  title: '회로이론 퀴즈',
  quote: '퀴즈는 25일에 보겠습니다.',
  start_ms: 662000,
  resolved_date: '2026-03-25',
  resolved_time: '18:00:00',
  date_candidates: ['2026-03-25'],
  checks: ['time_unknown', 7],
  lms_conflict: { item_id: 'u1', due_at: '2026-03-20T14:59:00Z' },
  confidence: '0.910',
  needs_confirmation: null,
  status: 'pending',
  chosen_date: null,
  registered_item_id: null,
  reminder_routine_seq: null,
  reminder_error: null,
};

describe('lecture_items 행', () => {
  it('앱 모양으로: 시각은 HH:mm, LMS 기존 날짜는 서울 날짜, 숫자 문자열은 수', () => {
    expect(toLectureItem(row)).toMatchObject({
      resolvedTime: '18:00',
      lmsPreviousYmd: '2026-03-20',
      confidence: 0.91,
      needsConfirmation: false,
      checks: ['time_unknown'],
      dateCandidates: ['2026-03-25'],
    });
  });
  it('서울 자정을 넘는 UTC 시각은 서울 날짜로 센다', () => {
    expect(
      toLectureItem({ ...row, lms_conflict: { item_id: 'u', due_at: '2026-03-20T15:30:00Z' } })!
        .lmsPreviousYmd,
    ).toBe('2026-03-21');
  });
  it('LMS 충돌 칸이 없거나 모양이 틀리면 기존 날짜 없음', () => {
    expect(toLectureItem({ ...row, lms_conflict: null })!.lmsPreviousYmd).toBeNull();
    expect(toLectureItem({ ...row, lms_conflict: { due_at: 5 } })!.lmsPreviousYmd).toBeNull();
  });
  it('모르는 종류는 other, 모르는 상태의 행은 버린다', () => {
    expect(toLectureItem({ ...row, kind: 'zzz' })!.kind).toBe('other');
    expect(toLectureItem({ ...row, status: 'zzz' })).toBeNull();
  });
});

describe('lecture_notes 행', () => {
  it('빠른 복습·상세 노트·표시한 순간', () => {
    expect(
      toLectureNotes({
        quick_review: ['가', 3, '나'],
        detailed_notes: '## 제목',
        marked_moments: [
          { at_ms: [2285000, 2290000], start_ms: 2280000, summary: '요약', is_actionable: true },
          { start_ms: 100, summary: 5 },
          { summary: '위치 없음' },
          'x',
        ],
      }),
    ).toEqual({
      quickReview: ['가', '나'],
      detailedNotes: '## 제목',
      marks: [
        { atMs: 2285000, summary: '요약', actionable: true },
        { atMs: 100, summary: '', actionable: false },
      ],
    });
  });
  it('빈 칸은 빈 값', () => {
    expect(
      toLectureNotes({ quick_review: null, detailed_notes: null, marked_moments: null }),
    ).toEqual({
      quickReview: [],
      detailedNotes: '',
      marks: [],
    });
  });
});

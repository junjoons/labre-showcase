import { describe, expect, it } from 'vitest';
import {
  DEADLINE_SAVED_ACTION,
  DEADLINE_SAVED_HEADER,
  DEADLINE_SAVED_NOTE,
  DEADLINE_SAVED_WEEK_HREF,
  deadlineSavedView,
} from './deadlineSavedModel';

// 서울 2026-12-08 10:00
const NOW = new Date('2026-12-08T01:00:00Z');

describe('deadlineSavedView(D-496)', () => {
  it('카드 값만으로 날짜·시각·D-day 칩·과목·제목을 만든다', () => {
    const view = deadlineSavedView(
      {
        title: '기말고사',
        course: '신호와시스템',
        dueAt: '2026-12-16T06:00:00Z', // 서울 12/16(수) 15:00
        timeUnknown: false,
      },
      NOW,
    );
    expect(view).toEqual({
      title: '기말고사',
      course: '신호와시스템',
      date: '12/16(수)',
      time: '15:00',
      whenText: '12/16(수) 15:00',
      chip: { label: 'D-8', tone: 'fill' },
    });
  });

  it('시각 미정(timeUnknown)이면 시각 없이 날짜만 낸다', () => {
    const view = deadlineSavedView(
      {
        title: '팀 발표',
        course: '회로이론',
        dueAt: '2026-12-16T14:59:00Z', // 서울 12/16(수) 23:59
        timeUnknown: true,
      },
      NOW,
    );
    expect(view).toEqual({
      title: '팀 발표',
      course: '회로이론',
      date: '12/16(수)',
      time: null,
      whenText: '12/16(수)',
      chip: { label: 'D-8', tone: 'fill' },
    });
  });

  it('자정 경계(서울 23:59 / UTC 날짜가 다른 때)를 서울 기준으로 계산한다', () => {
    // 서울 2026-12-16 23:59 (UTC 2026-12-16 14:59)
    const lateSeoul = deadlineSavedView(
      {
        title: '보고서 제출',
        course: '전자기학',
        dueAt: '2026-12-16T14:59:00Z',
        timeUnknown: false,
      },
      NOW,
    );
    expect(lateSeoul.date).toBe('12/16(수)');
    expect(lateSeoul.time).toBe('23:59');
    expect(lateSeoul.whenText).toBe('12/16(수) 23:59');

    // +09:00 표기의 서울 23:59도 같다
    const lateOffset = deadlineSavedView(
      {
        title: '보고서 제출',
        course: '전자기학',
        dueAt: '2026-12-16T23:59:00+09:00',
        timeUnknown: false,
      },
      NOW,
    );
    expect(lateOffset.date).toBe('12/16(수)');
    expect(lateOffset.time).toBe('23:59');

    // UTC는 12/15 15:00이지만 서울은 12/16 00:00 (자정 직후)
    const afterMidnightSeoul = deadlineSavedView(
      {
        title: '자정 마감',
        course: null,
        dueAt: '2026-12-15T15:00:00Z',
        timeUnknown: false,
      },
      // now도 UTC 12/15 15:00 = 서울 12/16 00:00 -> D-0
      new Date('2026-12-15T15:00:00Z'),
    );
    expect(afterMidnightSeoul.date).toBe('12/16(수)');
    expect(afterMidnightSeoul.time).toBe('00:00');
    expect(afterMidnightSeoul.whenText).toBe('12/16(수) 00:00');
    expect(afterMidnightSeoul.chip).toEqual({ label: 'D-0', tone: 'dday' });

    // now가 서울 12/15 23:59:59 (UTC 12/15 14:59:59)이고 마감이 서울 12/16 00:00 (UTC 12/15 15:00) -> D-1
    const acrossMidnight = deadlineSavedView(
      {
        title: '자정 마감',
        course: null,
        dueAt: '2026-12-15T15:00:00Z',
        timeUnknown: false,
      },
      new Date('2026-12-15T14:59:59Z'),
    );
    expect(acrossMidnight.date).toBe('12/16(수)');
    expect(acrossMidnight.chip).toEqual({ label: 'D-1', tone: 'dday' });
  });

  it('D-day 0·1은 dday 톤, 2 이상과 지난 마감은 fill 톤(deadlineColumn 규칙)', () => {
    const mk = (dueAt: string) =>
      deadlineSavedView({ title: '퀴즈', course: null, dueAt, timeUnknown: false }, NOW);

    expect(mk('2026-12-08T14:59:00Z').chip).toEqual({ label: 'D-0', tone: 'dday' });
    expect(mk('2026-12-09T14:59:00Z').chip).toEqual({ label: 'D-1', tone: 'dday' });
    expect(mk('2026-12-10T14:59:00Z').chip).toEqual({ label: 'D-2', tone: 'fill' });
    expect(mk('2026-12-07T14:59:00Z').chip).toEqual({ label: '마감 지남', tone: 'fill' });
  });

  it('과목이 null이거나 공백이면 course는 null이다', () => {
    const withNull = deadlineSavedView(
      { title: '동아리 발표', course: null, dueAt: '2026-12-10T06:00:00Z', timeUnknown: false },
      NOW,
    );
    expect(withNull.course).toBeNull();

    const withBlank = deadlineSavedView(
      { title: '동아리 발표', course: '   ', dueAt: '2026-12-10T06:00:00Z', timeUnknown: false },
      NOW,
    );
    expect(withBlank.course).toBeNull();
  });

  it('고정 문구 세 개와 이번 주 탭 경로 상수가 고정되어 있다', () => {
    expect(DEADLINE_SAVED_HEADER).toBe('일정에 넣었어요');
    expect(DEADLINE_SAVED_NOTE).toBe('이번 주 탭에 표시돼요');
    expect(DEADLINE_SAVED_ACTION).toBe('일정 보기');
    expect(DEADLINE_SAVED_WEEK_HREF).toBe('/week');
  });
});

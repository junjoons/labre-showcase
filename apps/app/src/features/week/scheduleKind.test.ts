import { describe, expect, it } from 'vitest';
import type { DeadlineItem, DeadlineSource } from '../../data/types';
import { kindWord, scheduleKind, type ScheduleKind } from './scheduleKind';

const base: DeadlineItem = {
  id: 'x',
  title: '예시 항목',
  course: '회로이론',
  ymd: '2026-12-07',
  time: '23:59',
  source: 'LMS',
  tag: '일반',
  todo: '제출',
  why: '',
  originalUrl: 'https://lms.example.com/x',
  confidence: 1,
};

const ALL_SOURCES: readonly DeadlineSource[] = [
  'LMS',
  '학사',
  '학과',
  '공과대학',
  '학생회',
  '구두',
  '직접',
];

const ALL_ITEM_KINDS: readonly DeadlineItem['itemKind'][] = [
  undefined,
  'assignment',
  'discussion',
  'video',
];

describe('scheduleKind(D-520)', () => {
  it('LMS 항목: assignment·video는 과제, discussion은 토론, itemKind 없음은 일정', () => {
    expect(scheduleKind({ ...base, source: 'LMS', itemKind: 'assignment' })).toBe('assignment');
    expect(scheduleKind({ ...base, source: 'LMS', itemKind: 'discussion' })).toBe('discussion');
    expect(scheduleKind({ ...base, source: 'LMS', itemKind: 'video' })).toBe('assignment');
    expect(scheduleKind({ ...base, source: 'LMS', itemKind: undefined })).toBe('event');
  });

  it('모든 source × itemKind 조합에서 LMS의 과제·토론·영상만 과제/토론이고 나머지는 전부 일정', () => {
    for (const source of ALL_SOURCES) {
      for (const itemKind of ALL_ITEM_KINDS) {
        const item: DeadlineItem = { ...base, source, ...(itemKind ? { itemKind } : {}) };
        const expected: ScheduleKind =
          source !== 'LMS'
            ? 'event'
            : itemKind === 'discussion'
              ? 'discussion'
              : itemKind === 'assignment' || itemKind === 'video'
                ? 'assignment'
                : 'event';
        expect(scheduleKind(item), `source=${source}, itemKind=${String(itemKind)}`).toBe(expected);
      }
    }
  });
});

describe('kindWord(D-520)', () => {
  it('네 종류의 한국어 이름', () => {
    expect(kindWord('assignment')).toBe('과제');
    expect(kindWord('discussion')).toBe('토론');
    expect(kindWord('event')).toBe('일정');
    expect(kindWord('reminder')).toBe('알림');
  });
});

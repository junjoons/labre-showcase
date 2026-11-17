import { describe, expect, it } from 'vitest';
import type { DeadlineItem } from '../../data';
import { rowColumn, rowSubLine } from './rowColumn';

const now = new Date('2026-03-04T03:00:00Z');
const base = {
  id: 'a',
  ymd: '2026-03-05',
  time: '23:59',
  title: '회로이론 1주차 강의 영상',
  todo: '강의 영상 끝까지 시청 · 출결 반영',
  source: 'LMS',
  tag: 'D-1',
} as DeadlineItem;

describe('이번 주 행 오른쪽 열', () => {
  it('시각과 D-day 칩만 쓴다(내일 같은 말 없음, D-1은 채움)', () => {
    const c = rowColumn(base, now);
    expect(c.time).toBe('23:59');
    expect(c.chip).toEqual({ label: 'D-1', tone: 'dday' });
    expect(JSON.stringify(c)).not.toContain('내일');
  });
  it('시각 미정 행은 시각 칸이 비고 부제에도 시각이 없다', () => {
    const u = { ...base, timeUnknown: true };
    expect(rowColumn(u, now).time).toBe('');
    expect(rowColumn(u, now).chip.label).toBe('D-1');
    expect(rowSubLine({ ...u, todo: '퀴즈' }, now)).not.toContain('23:59');
  });
  it('D-2 이상은 회색', () => {
    expect(rowColumn({ ...base, ymd: '2026-03-06' }, now).chip.tone).toBe('fill');
  });
  it('변경·확인 필요·선택은 그 칩이 D-day 자리를 맡는다', () => {
    expect(rowColumn({ ...base, tag: '변경' }, now).chip).toEqual({
      label: '변경',
      tone: 'changed',
    });
    expect(rowColumn({ ...base, tag: '확인 필요' }, now).chip).toEqual({
      label: '확인 필요',
      tone: 'check',
    });
    expect(rowColumn({ ...base, tag: '선택' }, now).chip).toEqual({ label: '선택', tone: 'na' });
  });
});

describe('이번 주 행 보조 줄', () => {
  it('시각은 오른쪽 열에 있으니 보조 줄에서 뺀다', () => {
    const s = rowSubLine(base, now);
    expect(s).toBe('LMS · 강의 영상 끝까지 시청 · 출결 반영');
    expect(s).not.toContain('23:59');
  });
  it('선택은 알림 없음 안내', () => {
    expect(rowSubLine({ ...base, tag: '선택', source: '학생회' } as DeadlineItem, now)).toBe(
      '학생회 · 알림 없음 · 브리핑에만',
    );
  });
  it('토론 표지와 영상 길이를 붙인다', () => {
    expect(rowSubLine({ ...base, itemKind: 'discussion' } as DeadlineItem, now)).toContain('토론');
    expect(rowSubLine({ ...base, itemKind: 'video', minutes: 52 } as DeadlineItem, now)).toContain(
      '영상 52분',
    );
  });
});

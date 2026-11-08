import { describe, expect, it } from 'vitest';
import type { MemoryItem } from '../../data/types';
import {
  deadlineLineText,
  groupMemories,
  memoryMeta,
  parseMemoryRefs,
  UNDO_BAR_MS,
} from './memoryModel';

const item = (seq: number, over: Partial<MemoryItem> = {}): MemoryItem => ({
  seq,
  kind: 'rule',
  body: `기억 ${seq}`,
  scope: 'global',
  source: 'explicit',
  createdAt: '2026-11-09T01:00:00Z',
  ...over,
});

describe('memoryMeta', () => {
  it('서울 날짜와 출처를 한 줄로', () => {
    expect(memoryMeta(item(1))).toBe('11월 9일 대화 · 직접 말함');
  });
  it('UTC 자정 직전은 서울 다음 날로 센다', () => {
    expect(memoryMeta(item(1, { createdAt: '2026-11-08T16:00:00Z' }))).toBe(
      '11월 9일 대화 · 직접 말함',
    );
  });
  it('고쳐 말함·앱에서 고침, 모르는 출처는 날짜만', () => {
    expect(memoryMeta(item(1, { source: 'correction' }))).toBe('11월 9일 대화 · 고쳐 말함');
    expect(memoryMeta(item(1, { source: 'app_edit' }))).toBe('11월 9일 · 앱에서 고침');
    expect(memoryMeta(item(1, { source: 'zzz' }))).toBe('11월 9일 대화');
  });
});

describe('deadlineLineText', () => {
  it('자리표시자를 한글 이름으로 바꾼다', () => {
    expect(deadlineLineText('[{course}] {title} · {due} · {video_length}')).toBe(
      '[과목] 제목 · 마감 · 영상 길이',
    );
  });
});

describe('groupMemories', () => {
  it('묶음 순서: 응답 규칙, 싫어하는 것, 좋아하는 것, 과목, 일정·사실, 설정. 빈 묶음은 뺀다', () => {
    const groups = groupMemories(
      [
        item(1, { kind: 'fact' }),
        item(2, { kind: 'like' }),
        item(3, { kind: 'dislike' }),
        item(4, { kind: 'rule' }),
        item(5, { kind: 'rule', scope: 'course:회로이론' }),
        item(6, { kind: 'entity' }),
        item(7, { kind: 'pattern' }),
      ],
      { deadlineLine: '{title} · {due}', replyTone: 'banmal' },
    );
    expect(groups.map((g) => g.title)).toEqual([
      '응답 규칙',
      '싫어하는 것',
      '좋아하는 것',
      '과목',
      '일정·사실',
      '설정',
    ]);
    expect(groups.map((g) => g.rows.map((r) => r.seq))).toEqual([
      [4],
      [3],
      [2],
      [5],
      [7, 6, 1],
      [null, null],
    ]);
  });
  it('묶음 안은 오래된 번호가 아니라 최근 것이 위, 같은 시각이면 큰 번호가 위', () => {
    const groups = groupMemories(
      [
        item(1, { createdAt: '2026-11-01T00:00:00Z' }),
        item(2, { createdAt: '2026-11-05T00:00:00Z' }),
        item(3, { createdAt: '2026-11-05T00:00:00Z' }),
      ],
      { deadlineLine: null, replyTone: 'haeyo' },
    );
    expect(groups[0]!.rows.map((r) => r.seq)).toEqual([3, 2, 1]);
  });
  it('설정 묶음: 마감 형식은 있을 때만, 말투는 반말일 때만. 둘 다 기본이면 묶음이 없다', () => {
    expect(groupMemories([], { deadlineLine: null, replyTone: 'haeyo' })).toEqual([]);
    const g = groupMemories([], { deadlineLine: '{title}', replyTone: 'banmal' });
    expect(g).toHaveLength(1);
    expect(g[0]!.rows.map((r) => r.body)).toEqual(['마감 한 줄 형식 · 제목', '답 말투 · 반말']);
    expect(g[0]!.rows.every((r) => r.seq === null)).toBe(true);
  });
  it('과목 기억은 kind가 무엇이든 과목 묶음에 간다', () => {
    const g = groupMemories([item(1, { kind: 'dislike', scope: 'course:전자기학' })], {
      deadlineLine: null,
      replyTone: 'haeyo',
    });
    expect(g.map((x) => x.title)).toEqual(['과목']);
  });
  it('행의 key는 서버 기억은 번호, 설정 행은 이름', () => {
    const g = groupMemories([item(9)], { deadlineLine: '{title}', replyTone: 'haeyo' });
    expect(g[0]!.rows[0]!.key).toBe('m9');
    expect(g[1]!.rows[0]!.key).toBe('setting-deadline');
  });
});

describe('parseMemoryRefs', () => {
  it('m3 -> 3, 모양이 다른 것은 버린다', () => {
    expect(parseMemoryRefs(['m3', 'm12'])).toEqual([3, 12]);
    expect(parseMemoryRefs(['m0', 'x1', 'm', 'm-1', ''])).toEqual([]);
  });
});

describe('되돌리기 바', () => {
  it('몇 초 동안만 보인다', () => {
    expect(UNDO_BAR_MS).toBeGreaterThanOrEqual(4000);
    expect(UNDO_BAR_MS).toBeLessThanOrEqual(10000);
  });
});

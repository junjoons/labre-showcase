import { describe, expect, it } from 'vitest';
import type { MemoryItem } from '../../data/types';
import {
  memoryDate,
  memoryGroups,
  memoryOrigin,
  memoryRows,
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

describe('memoryDate', () => {
  it('서울 날짜와 "대화"', () => {
    expect(memoryDate(item(1))).toBe('11월 9일 대화');
  });
  it('UTC 자정 직전은 서울 다음 날로 센다', () => {
    expect(memoryDate(item(1, { createdAt: '2026-11-08T16:00:00Z' }))).toBe('11월 9일 대화');
  });
  it('앱에서 고친 것은 대화가 아니다', () => {
    expect(memoryDate(item(1, { source: 'app_edit' }))).toBe('11월 9일 · 앱에서 고침');
  });
});

describe('memoryRows', () => {
  it('근거: 학생 말 인용이 있으면 따옴표로, 없으면 인용 없이 날짜만(지어내지 않음)', () => {
    const [a, b] = memoryRows([
      item(1, { evidenceQuote: '답은 짧게 해줘' }),
      item(2, { createdAt: '2026-11-08T00:00:00Z', evidenceQuote: null }),
    ]);
    expect(a).toMatchObject({
      seq: 1,
      body: '기억 1',
      quote: '\u201C답은 짧게 해줘\u201D',
      date: '11월 9일 대화',
    });
    expect(b).toMatchObject({ seq: 2, quote: null, date: '11월 8일 대화' });
    expect(memoryRows([item(3)])[0]!.quote).toBeNull();
    expect(memoryRows([item(3, { evidenceQuote: '  ' })])[0]!.quote).toBeNull();
  });
  it('묶음 머리 없이 한 줄 목록: 최근 것이 위, 같은 시각이면 큰 번호가 위', () => {
    const rows = memoryRows([
      item(1, { createdAt: '2026-11-01T00:00:00Z' }),
      item(2, { createdAt: '2026-11-05T00:00:00Z' }),
      item(3, { createdAt: '2026-11-05T00:00:00Z' }),
    ]);
    expect(rows.map((r) => r.seq)).toEqual([3, 2, 1]);
    expect(rows.map((r) => r.key)).toEqual(['m3', 'm2', 'm1']);
  });
  it('접근성 라벨은 지우기: 문장', () => {
    expect(memoryRows([item(1)])[0]!.deleteLabel).toBe('지우기: 기억 1');
  });
});

describe('출처 한 줄과 묶음(D-368)', () => {
  const meta = (o: Partial<MemoryItem>) => memoryRows([item(1, o)])[0]!.meta;
  it('origin별 출처 줄 뒤에 기존 날짜 줄을 한 줄로 잇는다', () => {
    expect(meta({ origin: 'student_said' })).toBe('대화에서 말씀하신 것 · 11월 9일 대화');
    expect(meta({ origin: 'card_pick' })).toBe('카드에서 고르신 것 · 11월 9일 대화');
    expect(meta({ origin: 'code_computed' })).toBe('Labre가 계산한 것 · 11월 9일 대화');
    expect(meta({ origin: 'model_inferred' })).toBe('Labre가 짐작한 것 · 11월 9일 대화');
    expect(meta({ origin: 'external' })).toBe('LMS에서 읽은 것 · 11월 9일 대화');
    expect(meta({ origin: 'student_said', source: 'app_edit' })).toBe(
      '대화에서 말씀하신 것 · 11월 9일 · 앱에서 고침',
    );
  });
  it('origin 없는 옛 응답은 source에서 정한다', () => {
    expect(memoryOrigin(item(1))).toBe('student_said');
    expect(memoryOrigin(item(1, { source: 'inferred' }))).toBe('model_inferred');
    expect(meta({ source: 'inferred' })).toBe('Labre가 짐작한 것 · 11월 9일 대화');
  });
  it('fact_tool이 쓴 fact만 자동 묶음, 나머지는 기억해 달라고 하신 것', () => {
    const g = memoryGroups([
      item(1),
      item(2, { kind: 'fact', createdBy: 'fact_tool', origin: 'external' }),
      item(3, { kind: 'fact', createdBy: 'chat_agent' }),
      item(4, { kind: 'rule', createdBy: 'fact_tool' }),
    ]);
    expect(g.map((x) => [x.key, x.rows.map((r) => r.seq)])).toEqual([
      ['auto', [2]],
      ['asked', [4, 3, 1]],
    ]);
    expect(g[0]!.rows[0]!.meta).toBe('LMS에서 읽은 것 · 11월 9일 대화');
  });
  it('빈 묶음은 내지 않는다', () => {
    expect(memoryGroups([item(1)]).map((x) => x.key)).toEqual(['asked']);
    expect(memoryGroups([])).toEqual([]);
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

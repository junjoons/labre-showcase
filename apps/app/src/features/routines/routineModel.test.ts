import { describe, expect, it } from 'vitest';
import { describeRoutine } from '../../../../../packages/shared/src/templates/routine';
import type { RoutineItem } from '../../data/types';
import {
  activeCount,
  nextRunsLine,
  nextText,
  parseRoutineRef,
  routineRows,
  ROUTINE_LIMIT,
  withStatus,
  mineLabel,
  DEFAULT_NOTE,
  DEFAULT_ROWS,
} from './routineModel';

const base = {
  event_offset: null,
  event_filter: null,
  nextRunAt: null,
} as const;

const once: RoutineItem = {
  ...base,
  seq: 1,
  title: '동아리 회의',
  trigger_type: 'once',
  run_at: '2026-11-10T06:00:00Z',
  rrule: null,
  dtstart_local: null,
  action: { type: 'notify', content: 'custom', text: '동아리 회의' },
  status: 'active',
  nextRunAt: '2026-11-10T06:00:00Z',
};
const weekly: RoutineItem = {
  ...base,
  seq: 2,
  title: '주간 마감 알림',
  trigger_type: 'recurring',
  run_at: null,
  rrule: 'FREQ=WEEKLY;BYDAY=MO',
  dtstart_local: '2026-11-09T09:00',
  action: { type: 'briefing', content: 'deadlines_week' },
  status: 'active',
  nextRunAt: '2026-11-16T00:00:00Z',
};
const event: RoutineItem = {
  ...base,
  seq: 3,
  title: '마감 당일 아침',
  trigger_type: 'event',
  run_at: null,
  rrule: null,
  dtstart_local: null,
  event_offset: { day_offset: 0, time: '08:00' },
  event_filter: { item_types: ['all'] },
  action: { type: 'briefing', content: 'deadline_items' },
  status: 'paused',
  nextRunAt: null,
};

describe('mineLabel', () => {
  it('n/10', () => {
    expect(mineLabel(2)).toBe('내가 만든 루틴 2/10');
    expect(mineLabel(0)).toBe('내가 만든 루틴 0/10');
  });
});

describe('routineRows', () => {
  it('새 번호가 위, 설명은 서버 카드와 같은 함수 결과', () => {
    const rows = routineRows([once, weekly, event]);
    expect(rows.map((r) => r.seq)).toEqual([3, 2, 1]);
    expect(rows[1]?.description).toBe(describeRoutine(weekly));
    expect(rows[1]?.description).toBe('매주 월 09:00 · 이번 주 마감');
    expect(rows[2]?.title).toBe('동아리 회의');
  });
  it('켜짐 여부는 상태에서', () => {
    const rows = routineRows([once, event]);
    expect(rows.map((r) => r.on)).toEqual([false, true]);
  });
  it('빈 목록은 빈 줄', () => {
    expect(routineRows([])).toEqual([]);
  });
});

describe('nextText', () => {
  it('켜진 행은 서울 시각 템플릿', () => {
    expect(nextText(once)).toBe('다음 11/10(화) 15:00');
  });
  it('꺼진 행은 꺼짐', () => {
    expect(nextText(event)).toBe('꺼져 있어요');
  });
  it('다음 회차가 없으면 종류별 한 줄', () => {
    expect(nextText({ ...weekly, nextRunAt: null })).toBe('다음 실행이 없어요');
    expect(nextText({ ...event, status: 'active' })).toBe('지금은 해당하는 마감이 없어요');
  });
});

describe('개수와 상태 바꾸기', () => {
  it('켜진 루틴만 센다. 상한은 10', () => {
    expect(activeCount([once, weekly, event])).toBe(2);
    expect(ROUTINE_LIMIT).toBe(10);
  });
  it('끄면 상태만, 지우면 목록에서 빠지고, 원본은 그대로', () => {
    const items = [once, weekly];
    expect(withStatus(items, 1, 'paused').map((r) => r.status)).toEqual(['paused', 'active']);
    expect(withStatus(items, 1, 'cancelled').map((r) => r.seq)).toEqual([2]);
    expect(items[0]?.status).toBe('active');
  });
  it('없는 번호는 그대로', () => {
    expect(withStatus([once], 9, 'paused')).toEqual([once]);
  });
});

describe('대화 카드 도우미', () => {
  it('다음 실행은 최대 3개를 서울 시각으로', () => {
    expect(
      nextRunsLine([
        '2026-11-10T06:00:00Z',
        '2026-11-17T06:00:00Z',
        '2026-11-24T06:00:00Z',
        '2026-12-01T06:00:00Z',
      ]),
    ).toBe('다음: 11/10(화) 15:00, 11/17(화) 15:00, 11/24(화) 15:00');
  });
  it('다음 실행이 없으면 null', () => {
    expect(nextRunsLine([])).toBeNull();
  });
  it('r<번호>만 번호로', () => {
    expect(parseRoutineRef('r12')).toBe(12);
    expect(parseRoutineRef('m12')).toBeNull();
    expect(parseRoutineRef('r0')).toBeNull();
    expect(parseRoutineRef('r1; drop')).toBeNull();
  });
});

describe('기본 알림 묶음(D-253)', () => {
  it('보내지 않는 월요일 주간 브리핑은 화면에 없다', () => {
    expect(DEFAULT_ROWS.map((r) => r.key)).toEqual(['system:d1']);
    expect(JSON.stringify(DEFAULT_ROWS)).not.toMatch(/주간 브리핑|월요일|매주 월/);
  });
  it('발송 경로에 없는 주 5건 예산·묶어 보내기를 약속하지 않는다', () => {
    expect(DEFAULT_NOTE).not.toContain('주 5건');
    expect(DEFAULT_NOTE).not.toContain('묶어 보내요');
  });
});

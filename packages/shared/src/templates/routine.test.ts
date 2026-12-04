import { describe, expect, it } from 'vitest';
import { routineCardSchema } from '../schema/routine';
import {
  LATE_PREFIX,
  MISSED_ROUTINE_LINE,
  ROUTINE_LIMIT_TEXT,
  ROUTINE_SAVE_FAILED,
  ROUTINE_SAVE_FAILED_AGAIN,
  SENT_SYSTEM_ROUTINES,
  describeRoutine,
  routineCancelledMessage,
  routineClarifyText,
  routineListText,
  routineNotifyText,
  routineOfferQuestion,
  routineSavedMessage,
  routineUpdatedMessage,
  type RoutineOfferOp,
  type RoutineOfferTone,
  type RoutineView,
} from './routine';

const kst = (s: string) => new Date(`${s}+09:00`);
const base = {
  run_at: null,
  rrule: null,
  dtstart_local: null,
  event_offset: null,
  event_filter: null,
} as const;
const weekly: RoutineView = {
  ...base,
  title: '이번 주 마감',
  trigger_type: 'recurring',
  rrule: 'FREQ=WEEKLY;BYDAY=MO',
  dtstart_local: '2026-11-09T09:00',
  action: { type: 'briefing', content: 'deadlines_week' },
};

describe('describeRoutine(D-59)', () => {
  it('종류마다 DB 칸으로 한 줄 설명을 만든다', () => {
    expect(describeRoutine(weekly)).toBe('매주 월 09:00 · 이번 주 마감');
    expect(
      describeRoutine({
        ...base,
        title: '팀플 회의',
        trigger_type: 'once',
        run_at: kst('2026-11-10T15:00:00').toISOString(),
        action: { type: 'notify', content: 'custom', text: '팀플 회의' },
      }),
    ).toBe('11/10(화) 15:00 · 팀플 회의');
    expect(
      describeRoutine({
        ...base,
        title: '마감 당일 알림',
        trigger_type: 'event',
        event_offset: { day_offset: 0, time: '08:00' },
        event_filter: { item_types: ['all'] },
        action: { type: 'notify', content: 'deadline_items' },
      }),
    ).toBe('마감 당일 08:00 · 그날 마감 묶음');
    expect(
      describeRoutine({
        ...base,
        title: '마감 전 알림',
        trigger_type: 'event',
        event_offset: { minutes_before: 180 },
        event_filter: { item_types: ['attendance'] },
        action: { type: 'notify', content: 'deadline_items' },
      }),
    ).toBe('마감 3시간 전 (출결 반영만) · 마감 알림');
    expect(
      describeRoutine({
        ...weekly,
        title: '물 마시기',
        rrule: 'FREQ=MONTHLY;BYMONTHDAY=-1;COUNT=3',
        action: { type: 'notify', content: 'custom' },
      }),
    ).toBe('매달 말일 09:00 · 3번 · 물 마시기');
  });
});

describe('카드(D-59)', () => {
  it('저장·바꾸기·취소 카드는 스키마를 지나고 다음 실행은 3개까지', () => {
    const runs = ['11-16', '11-23', '11-30', '12-07'].map((d) => kst(`2026-${d}T09:00:00`));
    const saved = routineSavedMessage('r3', weekly, runs);
    expect(routineCardSchema.parse(saved.card)).toMatchObject({
      type: 'routine_saved',
      ref: 'r3',
      description: '매주 월 09:00 · 이번 주 마감',
    });
    expect((saved.card as { next_runs: string[] }).next_runs).toHaveLength(3);
    expect(saved.body).toBe(
      '알림을 만들었어요: 매주 월 09:00 · 이번 주 마감\n다음: 11/16(월) 09:00, 11/23(월) 09:00, 11/30(월) 09:00',
    );
    const paused = routineUpdatedMessage('r3', { ...weekly, status: 'paused' }, runs);
    expect(paused.body).toBe('알림을 껐어요: 매주 월 09:00 · 이번 주 마감');
    expect(routineCardSchema.parse(paused.card)).toMatchObject({ status: 'paused', next_runs: [] });
    const cancelled = routineCancelledMessage('r3', weekly);
    expect(routineCardSchema.parse(cancelled.card)).toEqual({
      type: 'routine_cancelled',
      ref: 'r3',
    });
  });

  it('이벤트 루틴에 다가오는 마감이 없으면 그렇게 적는다', () => {
    const view: RoutineView = {
      ...base,
      title: '마감 당일 알림',
      trigger_type: 'event',
      event_offset: { day_offset: 0, time: '08:00' },
      event_filter: { item_types: ['all'] },
      action: { type: 'notify', content: 'deadline_items' },
    };
    expect(routineSavedMessage('r1', view, []).body).toMatch(/해당하는 마감이 없어요/);
  });
});

describe('고정 문구(D-59)', () => {
  it('목록은 기본 알림 둘을 붙인다', () => {
    const text = routineListText([
      { ref: 'r1', view: { ...weekly, status: 'paused' }, next: null },
    ]);
    expect(text).toContain('매주 월 09:00 · 이번 주 마감 · 꺼짐');
    for (const s of SENT_SYSTEM_ROUTINES) expect(text).toContain(s.description);
  });
  it('D-254: 보내지 않는 월요일 주간 브리핑은 기본 알림에 없다', () => {
    const defaults = routineListText([]).split('기본 알림')[1]!;
    expect(defaults).toContain('마감 전날 18:00 · 다음 날 마감 묶음');
    expect(defaults).not.toMatch(/브리핑|월요일|매주 월/);
    expect(SENT_SYSTEM_ROUTINES.map((s) => s.ref)).toEqual(['system:d1']);
  });
  it('되묻기와 알림 글', () => {
    expect(routineClarifyText('ampm', ['오전 3시', '오후 3시'])).toBe(
      '오전 3시인가요, 오후 3시인가요?',
    );
    expect(routineClarifyText('time')).toBe('몇 시에 알려 드릴까요?');
    expect(routineNotifyText('팀플 회의', '팀플 회의', true)).toBe(
      `${LATE_PREFIX}\n[알림] 팀플 회의`,
    );
  });
  it('안내 문장은 해요체다', () => {
    for (const text of [ROUTINE_LIMIT_TEXT, MISSED_ROUTINE_LINE]) {
      expect(text).toMatch(/요\.$/);
      expect(text).not.toMatch(/습니다/);
    }
  });
  it('저장 실패 두 줄(D-132 H1): 쉬운 이유·사과, 학생에게 다시 말하라고 넘기지 않고, 다시 할지는 질문 한 번', () => {
    expect(ROUTINE_SAVE_FAILED).not.toBe(ROUTINE_SAVE_FAILED_AGAIN);
    for (const text of [ROUTINE_SAVE_FAILED, ROUTINE_SAVE_FAILED_AGAIN]) {
      expect(text, text).toMatch(/죄송해요/);
      expect(text, text).toMatch(/저장/);
      expect(text, text).not.toMatch(/다시\s*말해\s*주세요|잠시\s*뒤에/);
      expect(text, text).not.toMatch(/습니다/);
      expect(text.match(/\?/g), text).toHaveLength(1);
      expect(text, text).toMatch(/요\?$/);
    }
  });
});

describe('routineOfferQuestion(D-335)', () => {
  it('모든 op×tone 조합과 2절 예문을 정확히 만든다', () => {
    // create (기본 tone = haeyo)
    expect(routineOfferQuestion({ op: 'create', when: '오늘 낮 12시' })).toBe(
      '오늘 낮 12시에 알려 드릴까요?',
    );
    expect(
      routineOfferQuestion({
        op: 'create',
        tone: 'haeyo',
        when: '내일 마감 아침 8시',
        title: '운영체제 과제',
        quoteTitle: true,
      }),
    ).toBe('내일 마감 아침 8시에 "운영체제 과제" 알려 드릴까요?');
    expect(
      routineOfferQuestion({
        op: 'create',
        when: '오늘 낮 12시',
        title: '운영체제 과제',
        quoteTitle: false,
      }),
    ).toBe('오늘 낮 12시에 알려 드릴까요?');
    expect(
      routineOfferQuestion({
        op: 'create',
        when: '오늘 낮 12시',
        title: null,
        quoteTitle: true,
      }),
    ).toBe('오늘 낮 12시에 알려 드릴까요?');
    expect(routineOfferQuestion({ op: 'create', tone: 'banmal', when: '오늘 낮 12시' })).toBe(
      '오늘 낮 12시에 알려 줄까?',
    );
    expect(
      routineOfferQuestion({
        op: 'create',
        tone: 'banmal',
        when: '오늘 낮 12시',
        title: '팀플 회의',
        quoteTitle: true,
      }),
    ).toBe('오늘 낮 12시에 "팀플 회의" 알려 줄까?');

    // update
    expect(
      routineOfferQuestion({
        op: 'update',
        title: '팀플 회의',
        newWhen: '오늘 낮 12시',
      }),
    ).toBe('"팀플 회의" 알림을 오늘 낮 12시로 바꿔 드릴까요?');
    expect(
      routineOfferQuestion({
        op: 'update',
        tone: 'haeyo',
        title: '팀플 회의',
        oldWhen: '오늘 낮 12시',
        newWhen: '내일 아침 8시',
      }),
    ).toBe('오늘 낮 12시에 맞춰 둔 "팀플 회의" 알림을 내일 아침 8시로 바꿔 드릴까요?');
    expect(
      routineOfferQuestion({
        op: 'update',
        tone: 'banmal',
        title: '팀플 회의',
        newWhen: '내일 아침 8시',
      }),
    ).toBe('"팀플 회의" 알림을 내일 아침 8시로 바꿔 줄까?');
    expect(
      routineOfferQuestion({
        op: 'update',
        tone: 'banmal',
        title: '팀플 회의',
        oldWhen: '오늘 낮 12시',
        newWhen: '내일 아침 8시',
      }),
    ).toBe('오늘 낮 12시에 맞춰 둔 "팀플 회의" 알림을 내일 아침 8시로 바꿔 줄까?');

    // pause
    expect(routineOfferQuestion({ op: 'pause', title: '팀플 회의' })).toBe(
      '"팀플 회의" 알림은 잠깐 꺼 둘까요?',
    );
    expect(routineOfferQuestion({ op: 'pause', tone: 'banmal', title: '팀플 회의' })).toBe(
      '"팀플 회의" 알림은 잠깐 꺼 둘까?',
    );

    // cancel
    expect(routineOfferQuestion({ op: 'cancel', title: '팀플 회의' })).toBe(
      '"팀플 회의" 알림은 없애 드릴까요?',
    );
    expect(routineOfferQuestion({ op: 'cancel', tone: 'banmal', title: '팀플 회의' })).toBe(
      '"팀플 회의" 알림은 없애 줄까?',
    );
  });

  it('조사 으로/로 경계(받침 없음, 받침 ㄹ, 일반 받침, 숫자 0·1·3·6, 그 밖)', () => {
    const update = (newWhen: string) =>
      routineOfferQuestion({ op: 'update', title: '마감', newWhen });

    expect(update('오늘 낮 12시')).toBe('"마감" 알림을 오늘 낮 12시로 바꿔 드릴까요?');
    expect(update('매주 월요일')).toBe('"마감" 알림을 매주 월요일로 바꿔 드릴까요?');
    expect(update('이번 주 금요일 오후 3시 30분')).toBe(
      '"마감" 알림을 이번 주 금요일 오후 3시 30분으로 바꿔 드릴까요?',
    );
    expect(update('12:00')).toBe('"마감" 알림을 12:00으로 바꿔 드릴까요?');
    expect(update('12:01')).toBe('"마감" 알림을 12:01로 바꿔 드릴까요?');
    expect(update('12:03')).toBe('"마감" 알림을 12:03으로 바꿔 드릴까요?');
    expect(update('12:06')).toBe('"마감" 알림을 12:06으로 바꿔 드릴까요?');
    expect(update('12:09')).toBe('"마감" 알림을 12:09로 바꿔 드릴까요?');
    expect(update('PM')).toBe('"마감" 알림을 PM로 바꿔 드릴까요?');
  });

  it('필수 입력이 비면 빈 문자열을 돌려준다', () => {
    expect(routineOfferQuestion({ op: 'create' })).toBe('');
    expect(routineOfferQuestion({ op: 'create', when: '   ' })).toBe('');
    expect(routineOfferQuestion({ op: 'update', title: '과제' })).toBe('');
    expect(routineOfferQuestion({ op: 'update', newWhen: '내일 8시' })).toBe('');
    expect(routineOfferQuestion({ op: 'update', title: null, newWhen: '내일 8시' })).toBe('');
    expect(routineOfferQuestion({ op: 'pause' })).toBe('');
    expect(routineOfferQuestion({ op: 'pause', title: '  ' })).toBe('');
    expect(routineOfferQuestion({ op: 'cancel' })).toBe('');
    expect(routineOfferQuestion({ op: 'cancel', title: null })).toBe('');
  });

  it('모든 op×tone 조합의 고정 글에 금지 낱말이나 알림 번호 꼴이 없다', () => {
    const ops: RoutineOfferOp[] = ['create', 'update', 'pause', 'cancel'];
    const tones: RoutineOfferTone[] = ['haeyo', 'banmal'];
    const outputs: string[] = [];

    for (const op of ops) {
      for (const tone of tones) {
        if (op === 'create') {
          outputs.push(
            routineOfferQuestion({ op, tone, when: '오늘 낮 12시' }),
            routineOfferQuestion({
              op,
              tone,
              when: '오늘 낮 12시',
              title: '과제 제출',
              quoteTitle: true,
            }),
          );
        } else if (op === 'update') {
          outputs.push(
            routineOfferQuestion({ op, tone, title: '과제 제출', newWhen: '내일 아침 8시' }),
            routineOfferQuestion({
              op,
              tone,
              title: '과제 제출',
              oldWhen: '오늘 낮 12시',
              newWhen: '내일 아침 8시',
            }),
          );
        } else {
          outputs.push(routineOfferQuestion({ op, tone, title: '과제 제출' }));
        }
      }
    }

    for (const text of outputs) {
      expect(text, text).not.toBe('');
      expect(text, text).not.toContain('죄송');
      expect(text, text).not.toContain('다시 한 번');
      expect(text, text).not.toContain('{{');
      expect(text, text).not.toMatch(/[or][a-zA-Z0-9]{5}/);
    }
  });
});

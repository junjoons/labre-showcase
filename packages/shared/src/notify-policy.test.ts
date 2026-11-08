import { describe, expect, it } from 'vitest';
import {
  MAX_ACTIVE_ROUTINES,
  USER_ROUTINE_DAILY_CAP,
  budgetedSends,
  isBlockedAt,
  userRoutineVerdict,
  NIGHT_BLOCK,
  nextAllowedTime,
  planNotifications,
  TASK_PUSH,
  WEEKLY_PUSH_BUDGET,
  type NightRules,
  type NotifyCandidate,
} from './notify-policy';

// 야간 차단을 다시 켠 설정(법률 검토 뒤 쓸 모양). 현재 설정 NIGHT_BLOCK은 아무것도 막지 않는다
const PROACTIVE_ON: NightRules = { ...NIGHT_BLOCK, proactive: true };
const kst = (s: string) => new Date(`${s}+09:00`);
const cand = (
  id: string,
  kind: NotifyCandidate['kind'],
  dueYmd: string,
  sendAt: string,
): NotifyCandidate => ({ id, kind, dueYmd, sendAt: kst(sendAt) });

describe('nextAllowedTime', () => {
  it('허용 시간대는 그대로', () => {
    expect(nextAllowedTime(kst('2026-03-04T08:00:00'), 'proactive', PROACTIVE_ON).getTime()).toBe(
      kst('2026-03-04T08:00:00').getTime(),
    );
    expect(nextAllowedTime(kst('2026-03-04T20:59:00'), 'proactive', PROACTIVE_ON).getTime()).toBe(
      kst('2026-03-04T20:59:00').getTime(),
    );
  });
  it('21시 이후는 다음 날 08:00', () => {
    expect(nextAllowedTime(kst('2026-03-04T21:00:00'), 'proactive', PROACTIVE_ON)).toEqual(
      kst('2026-03-05T08:00:00'),
    );
    expect(nextAllowedTime(kst('2026-03-04T23:59:00'), 'proactive', PROACTIVE_ON)).toEqual(
      kst('2026-03-05T08:00:00'),
    );
  });
  it('0~8시 이전은 같은 날 08:00', () => {
    expect(nextAllowedTime(kst('2026-03-05T00:00:00'), 'proactive', PROACTIVE_ON)).toEqual(
      kst('2026-03-05T08:00:00'),
    );
    expect(nextAllowedTime(kst('2026-03-05T07:59:00'), 'proactive', PROACTIVE_ON)).toEqual(
      kst('2026-03-05T08:00:00'),
    );
  });
});

describe('야간 규칙 (Q-25)', () => {
  const night = kst('2026-03-04T23:00:00');
  const day = kst('2026-03-04T12:00:00');
  const categories = ['proactive', 'task_response', 'ad'] as const;

  it('현재 설정에서는 세 분류 모두 밤에도 보내진다', () => {
    for (const c of categories) {
      expect(isBlockedAt(c, night)).toBe(false);
      expect(nextAllowedTime(night, c)).toEqual(night);
    }
    const r = planNotifications([cand('a', 'd1', '2026-03-05', '2026-03-04T23:00:00')]);
    expect(r.push[0]?.sendAt).toEqual(night);
  });

  it('설정에서 proactive만 켜면 proactive만 밤에 막히고 다음 08:00으로 미뤄진다', () => {
    expect(isBlockedAt('proactive', night, PROACTIVE_ON)).toBe(true);
    expect(isBlockedAt('task_response', night, PROACTIVE_ON)).toBe(false);
    expect(isBlockedAt('ad', night, PROACTIVE_ON)).toBe(false);
    expect(isBlockedAt('proactive', day, PROACTIVE_ON)).toBe(false);
    expect(nextAllowedTime(night, 'proactive', PROACTIVE_ON)).toEqual(kst('2026-03-05T08:00:00'));
    expect(nextAllowedTime(night, 'task_response', PROACTIVE_ON)).toEqual(night);
  });

  it('planNotifications도 같은 설정을 따른다', () => {
    const r = planNotifications(
      [cand('a', 'p2', '2026-03-05', '2026-03-04T23:00:00')],
      [],
      PROACTIVE_ON,
    );
    expect(r.push[0]?.sendAt).toEqual(kst('2026-03-05T08:00:00'));
  });
});

describe('작업 응답 푸시 문장 (D-19)', () => {
  it('넘겨받기·승인 두 종류뿐이고 고정 문장이라 주소·호스트·자리표시·숫자가 없다', () => {
    expect(Object.keys(TASK_PUSH).sort()).toEqual(['approval', 'handoff']);
    for (const push of Object.values(TASK_PUSH)) {
      const text = [push.title, push.body, push.action].join('\n');
      expect(push.title.length).toBeGreaterThan(0);
      expect(text).not.toMatch(/https?:|www\.|\.(ac\.kr|com|kr)\b|[{}$<>]|\d/);
    }
  });
});

describe('planNotifications', () => {
  it('P3는 푸시 없이 브리핑', () => {
    const r = planNotifications([cand('a', 'p3', '2026-03-05', '2026-03-04T18:00:00')]);
    expect(r.push).toEqual([]);
    expect(r.briefing).toEqual(['a']);
  });

  it('같은 날 마감 p2는 한 건으로 묶음', () => {
    const r = planNotifications([
      cand('a', 'p2', '2026-03-05', '2026-03-04T18:00:00'),
      cand('b', 'p2', '2026-03-05', '2026-03-04T18:00:00'),
    ]);
    expect(r.push).toHaveLength(1);
    expect(r.push[0]?.ids).toEqual(['a', 'b']);
  });

  it('d1·변경은 하루 한 슬롯으로 묶임', () => {
    const r = planNotifications([
      cand('a', 'd1', '2026-03-05', '2026-03-04T18:00:00'),
      cand('b', 'change', '2026-03-10', '2026-03-04T10:00:00'),
      cand('c', 'd1', '2026-03-06', '2026-03-04T18:00:00'),
    ]);
    expect(r.push).toHaveLength(1);
    expect(r.push[0]?.ids.sort()).toEqual(['a', 'b', 'c']);
  });

  it('야간 변경은 다음 날 아침 슬롯으로 밀려 그날 d1과 묶임', () => {
    const r = planNotifications(
      [
        cand('a', 'change', '2026-03-10', '2026-03-04T22:00:00'),
        cand('b', 'd1', '2026-03-06', '2026-03-05T08:00:00'),
      ],
      [],
      PROACTIVE_ON,
    );
    expect(r.push).toHaveLength(1);
    expect(r.push[0]?.sendAt).toEqual(kst('2026-03-05T08:00:00'));
  });

  it('주 5건 예산: 초과 p2는 브리핑, d1은 예산에 막히지 않음', () => {
    // 2026-03-02(월)~03-08(일)
    const p2 = Array.from({ length: 6 }, (_, i) =>
      cand(`p${i}`, 'p2', `2026-03-0${i + 3}`, `2026-03-0${i + 2}T12:00:00`),
    );
    const d1 = cand('d', 'd1', '2026-03-08', '2026-03-07T18:00:00');
    const r = planNotifications([...p2, d1]);
    expect(WEEKLY_PUSH_BUDGET).toBe(5);
    expect(r.push.flatMap((p) => p.ids).sort()).toEqual(['d', 'p0', 'p1', 'p2', 'p3', 'p4']);
    expect(r.briefing).toEqual(['p5']);
  });

  it('이미 보낸 건수를 예산에서 뺌, 다음 주는 새 예산', () => {
    const sent = [
      kst('2026-03-02T12:00:00'),
      kst('2026-03-03T12:00:00'),
      kst('2026-03-04T12:00:00'),
      kst('2026-03-05T12:00:00'),
    ];
    const r = planNotifications(
      [
        cand('a', 'p2', '2026-03-06', '2026-03-05T13:00:00'),
        cand('b', 'p2', '2026-03-07', '2026-03-06T13:00:00'),
        cand('c', 'p2', '2026-03-10', '2026-03-09T13:00:00'),
      ],
      sent,
    );
    expect(r.push.flatMap((p) => p.ids)).toEqual(['a', 'c']);
    expect(r.briefing).toEqual(['b']);
  });

  it('입력을 바꾸지 않음', () => {
    const input = [cand('a', 'p2', '2026-03-05', '2026-03-04T22:00:00')];
    const copy = structuredClone(input);
    planNotifications(input);
    expect(input).toEqual(copy);
  });
});

describe('user_routine 분류(D-59, Q-27)', () => {
  const night = kst('2026-03-04T23:30:00');

  it('학생당 하루 6건까지, 넘으면 cap', () => {
    expect(USER_ROUTINE_DAILY_CAP).toBe(6);
    expect(MAX_ACTIVE_ROUTINES).toBe(10);
    expect(userRoutineVerdict(5, night)).toEqual({ send: true });
    expect(userRoutineVerdict(6, night)).toEqual({ send: false, reason: 'cap' });
  });

  it('야간 제한은 꺼져 있고 분류 설정 한 곳에서만 켠다(Q-25)', () => {
    expect(NIGHT_BLOCK.user_routine).toBe(false);
    expect(isBlockedAt('user_routine', night)).toBe(false);
    expect(userRoutineVerdict(0, night, { ...NIGHT_BLOCK, user_routine: true })).toEqual({
      send: false,
      reason: 'night',
    });
  });

  it('루틴 알림은 주 5건 예산에 세지 않는다', () => {
    const at = kst('2026-03-02T09:00:00');
    const sent = [
      ...Array.from({ length: 6 }, () => ({ category: 'user_routine' as const, at })),
      { category: 'p2' as const, at },
    ];
    expect(budgetedSends(sent)).toEqual([at]);
    // 루틴 6건을 보낸 주에도 p2 4건은 더 푸시된다(예산 5 - p2 1)
    const r = planNotifications(
      ['03-03', '03-04', '03-05', '03-06'].map((d, i) =>
        cand(`p${i}`, 'p2', `2026-${d}`, `2026-${d}T12:00:00`),
      ),
      budgetedSends(sent),
    );
    expect(r.push).toHaveLength(WEEKLY_PUSH_BUDGET - 1);
    expect(r.briefing).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import {
  AI_USE_CHECKS,
  approvalReply,
  approvalScope,
  canApprove,
  formatRemaining,
  handoffCopy,
  taskCardView,
  taskProgress,
  taskSteps,
  elapsedText,
} from './taskCardModel';

describe('approvalScope', () => {
  it('승인은 1회로 보낸다: always는 워커 resume에서 영구 허가가 되므로 카드가 그걸 말하기 전엔 안 보낸다', () => {
    expect(approvalScope()).toBe('once');
  });
});

describe('approvalReply', () => {
  it('승인은 범위를 말하지 않고 다음부터 묻지 않는다는 약속도 하지 않는다', () => {
    expect(approvalReply(true)).toBe('승인했어요. 이어서 진행할게요.');
  });

  it('취소는 제출하지 않았다고 말한다', () => {
    expect(approvalReply(false)).toBe('취소했어요. 제출하지 않았어요.');
  });
});

describe('canApprove', () => {
  const none = { allowed: false, disclosed: false };

  it('AI가 쓴 과제가 아니면 확인 없이 열린다', () => {
    expect(canApprove(false, none)).toBe(true);
  });

  it('AI가 쓴 과제는 허용과 표기를 둘 다 확인해야 열린다', () => {
    expect(canApprove(true, none)).toBe(false);
    expect(canApprove(true, { allowed: true, disclosed: false })).toBe(false);
    expect(canApprove(true, { allowed: false, disclosed: true })).toBe(false);
    expect(canApprove(true, { allowed: true, disclosed: true })).toBe(true);
  });

  it('확인 항목은 허용과 표기 둘이다', () => {
    expect(AI_USE_CHECKS.map((c) => c.key)).toEqual(['allowed', 'disclosed']);
  });
});

describe('formatRemaining', () => {
  it('분:초로 표시한다', () => {
    expect(formatRemaining(180)).toBe('3:00');
    expect(formatRemaining(75)).toBe('1:15');
    expect(formatRemaining(9.9)).toBe('0:09');
  });
  it('0 미만은 0:00', () => {
    expect(formatRemaining(-5)).toBe('0:00');
  });
});

// 넘겨받기 카드 v2: 네 상태 A 처음(requested) · B 직접 하는 중(controlling) · C 끝남(finished) · D 시간 초과(stalled).
// 제목은 늘 서버 사유 그대로, C·D는 카드를 그리지 않아 null이다.
describe('handoffCopy (넘겨받기 카드 v2)', () => {
  const OLD_COPY = [
    '직접 필요',
    '작업이 중간에 멈췄어요.',
    '시간이 오래 걸려서 멈췄어요. 같은 일을 이어서 다시 해 볼게요.',
    '이어서 진행할게요.',
    '라이브 뷰로 가기',
    '끝내면 Labre가 이어서 진행해요.',
  ];
  it('A 처음: 이름표·본문을 글자 그대로, 주 행 + 다 했어요 글자 버튼(finishable일 때만)', () => {
    expect(handoffCopy('보안 문자는 직접 입력해 주세요', 'requested', true)).toEqual({
      tag: '직접 해 주실 차례예요',
      title: '보안 문자는 직접 입력해 주세요',
      body: '라이브 뷰에서 직접 마치면 Labre가 이어서 해요.',
      layout: 'row',
      finish: true,
    });
    expect(handoffCopy('보안 문자', 'requested')).toMatchObject({ layout: 'row', finish: false });
  });
  it('B 직접 하는 중: 이름표·본문을 글자 그대로, 작은 캡슐(finishable이 아니면 라이브 뷰 열기 하나)', () => {
    expect(handoffCopy('보안 문자는 직접 입력해 주세요', 'controlling', true)).toEqual({
      tag: '직접 하는 중이에요',
      title: '보안 문자는 직접 입력해 주세요',
      body: "마쳤으면 '다 했어요'를 눌러 주세요. Labre가 이어서 해요.",
      layout: 'capsules',
      finish: true,
    });
    expect(handoffCopy('보안 문자', 'controlling', false)).toMatchObject({
      layout: 'capsules',
      finish: false,
    });
  });
  it('C 끝남·D 시간 초과는 카드를 그리지 않는다(null, 상태 줄·접힌 줄·오류 글 없음)', () => {
    expect(handoffCopy('보안 문자', 'finished', true)).toBeNull();
    expect(handoffCopy('보안 문자', 'stalled', true)).toBeNull();
  });
  it('옛 문구 여섯 개는 어느 상태의 결과에도 없다', () => {
    for (const state of ['requested', 'controlling', 'finished', 'stalled'] as const) {
      for (const canFinish of [false, true]) {
        const text = JSON.stringify(
          handoffCopy('학생이 직접 해야 하는 단계입니다.', state, canFinish),
        );
        for (const old of OLD_COPY) expect(text).not.toContain(old);
      }
    }
  });
});

describe('taskCardView', () => {
  it('진행 중 작업은 한 줄 상태와 중지 버튼을 보인다', () => {
    expect(
      taskCardView({ line: '작업하고 있어요', actions: true, hasOpenLive: false, hasStop: true }),
    ).toEqual({
      line: '작업하고 있어요',
      showOpenLive: false,
      showStop: true,
    });
  });

  it('넘겨받기 카드가 없는 작업은 라이브 뷰와 중지 버튼을 함께 보인다', () => {
    expect(
      taskCardView({ line: '작업하고 있어요', actions: true, hasOpenLive: true, hasStop: true }),
    ).toEqual({
      line: '작업하고 있어요',
      showOpenLive: true,
      showStop: true,
    });
  });

  it('같은 작업에 살아 있는 넘겨받기 카드가 있으면 라이브 뷰 버튼을 숨기고 중지는 남긴다', () => {
    expect(
      taskCardView({
        line: '직접 해 주실 차례예요',
        actions: true,
        hasOpenLive: true,
        handoffLive: true,
        hasStop: true,
      }),
    ).toEqual({ line: '직접 해 주실 차례예요', showOpenLive: false, showStop: true });
  });

  it('승인 대기 중(actions=false)이면 상태 줄만 남기고 버튼을 숨긴다', () => {
    expect(
      taskCardView({ line: '작업하고 있어요', actions: false, hasOpenLive: true, hasStop: true }),
    ).toEqual({
      line: '작업하고 있어요',
      showOpenLive: false,
      showStop: false,
    });
  });

  it('멈춘 작업(line=null)은 상태 줄과 중지 버튼을 모두 숨기고, 넘겨받기 카드도 없어 멈춤 안내가 어디에도 없다(넘겨받기 카드 v2)', () => {
    const task = taskCardView({ line: null, actions: true, hasOpenLive: false, hasStop: true });
    expect(task).toEqual({ line: null, showOpenLive: false, showStop: false });
    expect(taskCardView({ line: null, actions: true, hasOpenLive: true, hasStop: true })).toEqual({
      line: null,
      showOpenLive: false,
      showStop: false,
    });
    // 넘겨받기 카드 v2: 시간 초과 카드는 접힌 줄로도 남지 않는다
    expect(handoffCopy('학생이 직접 해야 하는 단계입니다.', 'stalled')).toBeNull();
  });
});

describe('taskProgress (D-380)', () => {
  const T0 = 1_000_000;
  const at = (sec: number) => T0 + sec * 1000;

  it('단계별 해요체 한 줄', () => {
    const line = (stage: string) => taskProgress({ stage, startedAtMs: T0, nowMs: at(1) })?.line;
    expect(line('reading_fresh')).toBe('학교 사이트에서 새로 읽고 있어요');
    expect(line('login')).toBe('학교에 로그인하는 중이에요');
    expect(line('browser')).toBe('학교 사이트에서 찾는 중이에요');
    expect(line('waiting_student')).toBe('직접 해 주실 단계예요');
  });

  it('59초까지는 오래 걸림 줄이 없고 61초부터 같은 카드에 더한다', () => {
    const slow = (sec: number) =>
      taskProgress({ stage: 'browser', startedAtMs: T0, nowMs: at(sec) })?.slow;
    expect(slow(59)).toBeNull();
    expect(slow(61)).toBe('조금 오래 걸리고 있어요');
  });

  it('stage가 없는 옛 응답은 null(기존 카드)', () => {
    expect(taskProgress({ stage: null, startedAtMs: T0, nowMs: at(90) })).toBeNull();
    expect(taskProgress({ startedAtMs: T0, nowMs: at(90) })).toBeNull();
  });

  it('blocked는 fact_line을 그대로, student_needed false면 다시 말하라는 문장이 없다', () => {
    const v = taskProgress({
      stage: 'blocked',
      block: { fact_line: '학교 사이트가 점검 중이에요.', student_needed: false },
      startedAtMs: T0,
      nowMs: at(120),
    });
    expect(v?.line).toBe('학교 사이트가 점검 중이에요.');
    expect(v?.slow).toBeNull();
    expect(JSON.stringify(v)).not.toMatch(/다시 말씀|다시 말해|다시 요청/);
  });

  it('done이면 null(기존 결과 카드)', () => {
    expect(taskProgress({ stage: 'done', startedAtMs: T0, nowMs: at(1) })).toBeNull();
  });
});

describe('taskSteps', () => {
  const states = (stage?: string | null) => taskSteps(stage)?.map((s) => s.state);
  it('칸 이름은 로그인·확인·정리', () => {
    expect(taskSteps('login')?.map((s) => s.label)).toEqual(['로그인', '확인', '정리']);
  });
  it('login은 칸 1 진행 중', () => {
    expect(states('login')).toEqual(['active', 'todo', 'todo']);
  });
  it('reading_fresh·browser는 칸 1 완료, 칸 2 진행 중', () => {
    expect(states('reading_fresh')).toEqual(['done', 'active', 'todo']);
    expect(states('browser')).toEqual(['done', 'active', 'todo']);
  });
  it('waiting_student는 칸 2에서 직접 해 주실 단계로 멈춘다(진행 중 아님)', () => {
    expect(states('waiting_student')).toEqual(['done', 'hold', 'todo']);
  });
  it('blocked·없음·알 수 없는 값·done은 막대를 숨긴다', () => {
    for (const s of ['blocked', 'done', 'zzz', '', null, undefined])
      expect(taskSteps(s)).toBeNull();
  });
});

describe('elapsedText', () => {
  it('60초까지는 초, 넘으면 분(내림)', () => {
    expect(elapsedText(0)).toBe('0초째');
    expect(elapsedText(59)).toBe('59초째');
    expect(elapsedText(60)).toBe('60초째');
    expect(elapsedText(61)).toBe('1분째');
    expect(elapsedText(3599)).toBe('59분째');
    expect(elapsedText(3600)).toBe('60분째');
  });
  it('음수·소수는 0 이상 정수로', () => {
    expect(elapsedText(-5)).toBe('0초째');
    expect(elapsedText(12.9)).toBe('12초째');
  });
});

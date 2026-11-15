import { describe, expect, it } from 'vitest';
import {
  DEMO_TASK_REPLY,
  TASK_PLACES,
  type TaskStage,
  TASKS_OFF_REPLY,
  taskAcceptedText,
  taskCostCapText,
  taskDailyCapText,
  taskStageSay,
  webTaskLine,
} from './task';

describe('일 맡김 확인 템플릿 (D-52)', () => {
  it('짧은 해요체 문장 하나이고 목표를 되풀이하지 않는다', () => {
    const text = taskAcceptedText();
    expect(text).toBe('네, 바로 볼게요.');
    expect(text).not.toMatch(/\n|맡|작업|에이전트|카드|습니다|어디까지/);
  });
});

describe('체험 모드 작업 거부 템플릿 (D-114)', () => {
  it('한 줄 해요체이고 체험 모드임을 말한다', () => {
    expect(DEMO_TASK_REPLY).toBe('체험 모드에서는 웹 작업을 맡길 수 없어요.');
    expect(DEMO_TASK_REPLY).not.toMatch(/\n|습니다/);
  });
});

describe('테스트 범위 스위치 템플릿 (D-115)', () => {
  it('off 거부 카드는 카드에 적힌 문장 그대로다', () => {
    expect(TASKS_OFF_REPLY).toBe(
      '지금 테스트 기간이라 웹 작업 맡기기는 꺼져 있어요. 마감·출결 질문은 그대로 돼요.',
    );
  });

  it('웹 작업 줄(D-146): 상태 셋, 남은 건수는 정상 값일 때만, 끝 부호 없음', () => {
    expect(webTaskLine({ state: 'open' })).toBe('웹 작업: 맡길 수 있어요');
    expect(webTaskLine({ state: 'open', left: 0 })).toBe('웹 작업: 맡길 수 있어요(오늘 0건 남음)');
    expect(webTaskLine({ state: 'open', left: 3 })).toBe('웹 작업: 맡길 수 있어요(오늘 3건 남음)');
    expect(webTaskLine({ state: 'open', left: -1 })).toBe('웹 작업: 맡길 수 있어요');
    expect(webTaskLine({ state: 'open', left: 1.5 })).toBe('웹 작업: 맡길 수 있어요');
    expect(webTaskLine({ state: 'used_up' })).toBe('웹 작업: 오늘 맡길 수 있는 건수를 다 썼어요');
    expect(webTaskLine({ state: 'off' })).toBe('웹 작업: 지금은 맡길 수 없어요');
    for (const s of [{ state: 'open' }, { state: 'used_up' }, { state: 'off' }] as const)
      expect(webTaskLine(s)).not.toMatch(/[.!?]$|\n|task_create|습니다/);
  });

  it('비용 상한 카드는 지금까지 단계 수를 싣고, 이상한 값은 0으로 쓴다', () => {
    expect(taskCostCapText(12)).toBe('비용 상한에 닿아 여기서 멈췄어요. 지금까지 12단계를 했어요.');
    expect(taskCostCapText(-1)).toContain('지금까지 0단계');
    expect(taskCostCapText(Number.NaN)).toContain('지금까지 0단계');
  });

  it('하루 작업 상한 답은 상한 수를 싣고 해요체 한 줄이다', () => {
    const text = taskDailyCapText(2);
    expect(text).toContain('웹 작업 2건을 다 썼어요');
    expect(text).not.toMatch(/\n|습니다/);
  });
});

// D-166 진행의 말: 맡긴 일이 어디까지 됐는지 사람 말 재료(stage_say). 내부 상태 말(대기 중, 시작 전, 단계)이 없고 주소가 없다
describe('맡긴 일 진행의 말 (D-166)', () => {
  const stages: TaskStage[] = [
    { kind: 'queued' },
    { kind: 'starting' },
    { kind: 'waiting_approval' },
    { kind: 'waiting_human' },
    ...TASK_PLACES.flatMap((place) => [
      { kind: 'entered' as const, place },
      { kind: 'looking' as const, place },
    ]),
  ];

  it('모든 문장이 해요체 한 문장이고 끝 부호로 끝나며 내부 상태 말이 없다', () => {
    for (const s of stages) {
      const text = taskStageSay(s);
      expect(text).toMatch(/요[.!?]$/);
      expect(text).not.toMatch(/대기|시작 전|단계|queued|running|\n|습니다|https?:|\//);
    }
  });

  it('방금 맡긴 일은 이제 시작한다고, 들어간 곳·보는 곳은 페이지 종류 이름으로 말한다', () => {
    expect(taskStageSay({ kind: 'queued' })).toBe('방금 맡겨서 이제 시작해요.');
    expect(taskStageSay({ kind: 'entered', place: 'grades' })).toBe('성적 페이지까지 들어갔어요.');
    expect(taskStageSay({ kind: 'looking', place: 'grades' })).toBe('성적 페이지를 보고 있어요.');
    expect(taskStageSay({ kind: 'looking', place: 'discussions' })).toBe(
      '토론 게시판을 보고 있어요.',
    );
    expect(taskStageSay({ kind: 'entered', place: 'site' })).toBe('학교 사이트까지 들어갔어요.');
  });
});

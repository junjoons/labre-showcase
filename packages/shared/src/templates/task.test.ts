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
  orderDoneLine,
  orderDoneText,
  offerSentence,
} from './task';
import { OFFER_KINDS } from '../policy';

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

describe('카드 없이 한 일 목록 (결정 10, D-242)', () => {
  const at = new Date('2026-11-20T05:03:00Z');
  it('무엇·어디·대상·넣은 값·서울 시각을 한 줄에 적는다', () => {
    expect(
      orderDoneText([
        {
          what: 'submit',
          site: 'learning.hanyang.ac.kr',
          target: '제출',
          values: [{ label: '제목', value: '3주차 보고서' }],
          at,
          ok: true,
        },
      ]),
    ).toBe(
      '시키신 대로 승인 카드 없이 한 일:\n- 과제 제출 · learning.hanyang.ac.kr · "제출" · 넣은 값: 제목 3주차 보고서 · 11/20 14:03',
    );
  });
  it('끝나지 않은 일은 그대로 적고, 페이지 글의 제어 문자는 지우고 줄인다', () => {
    const line = orderDoneLine({
      what: 'send',
      site: null,
      target: '보내‮기'.padEnd(60, '가'),
      values: [],
      at,
      ok: false,
    });
    expect(line).toMatch(/^보내기 · "보내 기가+…" · 11\/20 14:03 · 끝나지 않음$/);
    expect(line).not.toContain('‮');
  });
  it('값은 세 개까지 보이고 나머지는 수로 적는다. 목록이 비면 빈 글이다', () => {
    const values = ['a', 'b', 'c', 'd'].map((v) => ({ label: v, value: v }));
    expect(
      orderDoneLine({ what: 'apply', site: 's.example', target: null, values, at, ok: true }),
    ).toContain('넣은 값: a a, b b, c c 외 1개');
    expect(orderDoneText([])).toBe('');
  });
});

describe('제안 문장(결정 10 제안 수락, D-244)', () => {
  it('항목이 있으면 그 자리 하나와 행동으로 묻는다', () => {
    expect(offerSentence('submit', 'dab2c')).toBe('{{item:dab2c}} 제출해 드릴까요?');
    expect(offerSentence('withdraw', 'dab2c')).toBe('{{item:dab2c}} 수강 철회해 드릴까요?');
  });

  it('항목이 없으면 학교 사이트에서 하는 일로 묻는다', () => {
    expect(offerSentence('apply', null)).toBe('학교 사이트에서 신청해 드릴까요?');
  });

  it('종류마다 문장이 있고 모두 물음으로 끝난다', () => {
    for (const kind of OFFER_KINDS) {
      expect(offerSentence(kind, null)).toMatch(/드릴까요\?$/);
      expect(offerSentence(kind, 'dab2c')).toMatch(/^\{\{item:dab2c\}\} \S/);
    }
  });
});

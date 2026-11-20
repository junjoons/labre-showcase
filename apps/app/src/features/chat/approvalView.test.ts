import { describe, expect, it } from 'vitest';
import { approvalView, orderDoneOf, orderStepLabel, shortValue } from './approvalView';
import { buildLive } from './liveModel';
import { readQaChatFixture } from './qaChatFixture';

const field = (key: string, label: string, value: string) => ({ key, label, value, hash: 'h' });
const row = (over: Record<string, unknown> = {}) => ({
  id: 'a1',
  task_id: 't1',
  tier: 'approve',
  action: 'left_click',
  summary: null,
  status: 'pending',
  ...over,
});

describe('approvalView', () => {
  it('evidence의 칸으로 무엇을·어디에·어떤 값으로를 채운다(도구 이름은 안 나온다)', () => {
    const v = approvalView(
      row({
        kinds: ['click'],
        fields: [
          field('site', '어디에', 'learning.hanyang.ac.kr'),
          field('destination', '주소', 'https://learning.hanyang.ac.kr/courses/1/assignments/2'),
          field('target', '대상', '최종 제출'),
          field('value:e1', '제목', '3주차 보고서'),
          field('value:e2', '비밀번호', '••••'),
        ],
        changed: null,
        ai_submission: false,
      }),
    );
    expect(v.what).toBe('제출 · "최종 제출"');
    expect(v.where).toBe('learning.hanyang.ac.kr');
    expect(v.values).toEqual([
      { label: '제목', value: '3주차 보고서' },
      { label: '비밀번호', value: '••••' },
    ]);
    expect(v.reason).toBeNull();
    expect(JSON.stringify(v)).not.toContain('left_click');
  });

  it('Realtime의 전체 행(evidence 객체)도 같은 결과', () => {
    const evidence = {
      kinds: ['click'],
      fields: [field('site', '어디에', 'a.example.com'), field('target', '대상', '보내기')],
      changed: null,
      ai_submission: false,
      identity: 'x',
      screenshot_id: 's',
    };
    const v = approvalView(row({ evidence }));
    expect(v).toMatchObject({ what: '메시지 보내기 · "보내기"', where: 'a.example.com' });
  });

  it('site 칸이 없으면 주소의 호스트를 쓴다', () => {
    const v = approvalView(
      row({ kinds: ['submit'], fields: [field('destination', '주소', 'https://x.ac.kr/a?b=1')] }),
    );
    expect(v.where).toBe('x.ac.kr');
    expect(v.what).toBe('제출');
  });

  it('항상 묻는 일이면 왜 묻는지 한 줄', () => {
    const v = approvalView(
      row({ kinds: ['click'], fields: [field('target', '대상', '휴학 신청')] }),
    );
    expect(v.what).toBe('되돌릴 수 없는 학사 처리 · "휴학 신청"');
    expect(v.reason).toBe('되돌릴 수 없는 학사 처리는 시키셔도 항상 여쭤봐요');
    const pay = approvalView(
      row({ kinds: ['click'], fields: [field('target', '대상', '결제하기')] }),
    );
    expect(pay.reason).toBe('결제는 시키셔도 항상 여쭤봐요');
  });

  it('AI가 쓴 글의 제출은 과제 제출 + 사유 + aiUse', () => {
    const v = approvalView(
      row({
        action: 'ai_submit',
        kinds: ['click'],
        fields: [field('target', '대상', '제출')],
        ai_submission: true,
      }),
    );
    expect(v).toMatchObject({ what: '과제 제출 · "제출"', aiUse: true });
    expect(v.reason).toBe('AI가 쓴 글을 내는 일은 시키셔도 항상 여쭤봐요');
  });

  it('값이 붙은 바깥 이동은 이동과 사유', () => {
    const v = approvalView(
      row({
        action: 'navigate_external',
        kinds: ['navigate'],
        fields: [
          field('site', '어디에', 'evil.example'),
          field('destination', '주소', '주소에 값이 붙어 있음'),
        ],
      }),
    );
    expect(v).toMatchObject({ what: '다른 사이트로 이동', where: 'evil.example' });
    expect(v.reason).toBe('값이 붙은 주소로 다른 사이트에 가는 일이라 여쭤봐요');
  });

  it('다시 묻는 카드는 바뀐 값만 보이고 사유를 단다', () => {
    const v = approvalView(
      row({
        kinds: ['click'],
        fields: [
          field('target', '대상', '제출'),
          field('value:a', '제목', '그대로'),
          field('value:b', '내용', '바뀜'),
        ],
        changed: ['value:b'],
      }),
    );
    expect(v.values).toEqual([{ label: '내용', value: '바뀜' }]);
    expect(v.reason).toBe('승인하신 뒤 바뀐 부분만 다시 여쭤봐요');
  });

  it('evidence가 없거나 옛 모양이면 쉬운 말로(영문 도구 이름 금지)', () => {
    expect(approvalView(row())).toMatchObject({ what: '웹에서 진행할 일', where: '', values: [] });
    expect(approvalView(row({ evidence: { fields: 'bad' } })).what).toBe('웹에서 진행할 일');
    expect(approvalView(row({ action: 'ai_submit' }))).toMatchObject({
      what: '과제 제출',
      aiUse: true,
    });
    expect(approvalView(row({ summary: '신청서 제출' })).what).toBe('신청서 제출');
    expect(approvalView(row({ kinds: ['left_click'], fields: [] })).what).toBe('웹에서 진행할 일');
  });

  it('알 수 없는 행동은 대상 이름과 함께 쉬운 말', () => {
    const v = approvalView(row({ kinds: ['click'], fields: [field('target', '대상', '확인')] }));
    expect(v.what).toBe('웹에서 진행할 일 · "확인"');
  });

  it('페이지 글은 제어 문자를 지우고 길면 줄인다', () => {
    expect(shortValue('a‮b\nc')).toBe('a b c');
    expect(shortValue('가'.repeat(80))).toBe(`${'가'.repeat(40)}…`);
  });
});

describe('orderDoneOf', () => {
  const card = (n: number) => ({
    order_done: Array.from({ length: n }, () => ({ what: 'submit', site: 'x', at: 'y', ok: true })),
  });
  it('결과 글 끝의 코드 목록을 보고문과 떼어 낸다', () => {
    const body = [
      '제출했어요.',
      '',
      '시키신 대로 승인 카드 없이 한 일:',
      '- 과제 제출 · learning.hanyang.ac.kr · "제출" · 11/20 14:03',
    ].join('\n');
    expect(orderDoneOf(body, card(1))).toEqual({
      report: '제출했어요.',
      lines: [{ text: '과제 제출 · learning.hanyang.ac.kr · "제출" · 11/20 14:03', ok: true }],
    });
  });
  it('끝나지 않은 줄은 ok false', () => {
    const body = '보고\n\n시키신 대로 승인 카드 없이 한 일:\n- 신청 · 11/20 14:03 · 끝나지 않음';
    expect(orderDoneOf(body, { order_done: [{ ok: false }] })?.lines).toEqual([
      { text: '신청 · 11/20 14:03 · 끝나지 않음', ok: false },
    ]);
  });
  it('card.order_done 수와 끝 줄이 맞지 않으면 떼지 않는다(모델 글이 흉내 내도)', () => {
    const fake = '시키신 대로 승인 카드 없이 한 일:\n- 결제 · 가짜';
    expect(orderDoneOf(fake, null)).toBeNull();
    expect(orderDoneOf(fake, card(2))).toBeNull();
    expect(orderDoneOf(`보고\n${fake}\n- 하나 더`, card(1))).toBeNull();
    expect(orderDoneOf('보고', card(0))).toBeNull();
  });
});

describe('orderStepLabel', () => {
  it('지시 허가 기록 행 → 작업 진행 줄', () => {
    expect(orderStepLabel({ order: { families: ['upload', 'submit'], ok: true } })).toBe(
      '지시하신 대로 진행 · 과제 제출',
    );
    expect(orderStepLabel({ evidence: { order: { families: ['send'], ok: false } } })).toBe(
      '지시하신 대로 진행 · 보내기 · 끝나지 않음',
    );
    expect(orderStepLabel({})).toBe('지시하신 대로 진행');
  });
});

describe('QA 장면(D-243)', () => {
  const scene = (name: string) =>
    buildLive(readQaChatFixture((k) => (k === 'qaChatFixture' ? name : undefined))!);
  it('approvalNew: 값 여러 줄, 비밀 칸 가림', () => {
    const a = scene('approvalNew').find((i) => i.kind === 'approval');
    expect(a).toMatchObject({ what: '제출 · "신청서 제출"', where: 'scholarship.example.ac.kr' });
    expect(a && 'values' in a ? a.values?.length : 0).toBe(3);
  });
  it('approvalAsk: 왜 묻는지 한 줄', () => {
    const a = scene('approvalAsk').find((i) => i.kind === 'approval');
    expect(a).toMatchObject({ reason: '되돌릴 수 없는 학사 처리는 시키셔도 항상 여쭤봐요' });
  });
  it('orderDone: 결과 카드 목록과 진행 단계', () => {
    const items = scene('orderDone');
    expect(items.find((i) => i.kind === 'result')).toMatchObject({
      title: '교내장학 신청서를 냈어요. 접수 확인 메일은 내일 온대요.',
      done: [{ ok: true }, { ok: false }],
    });
    const task = items.find((i) => i.kind === 'task');
    expect(task && 'steps' in task ? task.steps.map((s) => s.label) : []).toContain(
      '지시하신 대로 진행 · 과제 제출',
    );
  });
});

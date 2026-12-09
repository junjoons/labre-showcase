import { describe, expect, it } from 'vitest';
import { WEEKLY_LIMIT_USD, usagePercent, usageView } from './usage';

const zero = {
  totalUsd: 0,
  aiUsd: 0,
  kernelUsd: 0,
  sttUsd: 0,
  notesUsd: 0,
  sttSeconds: 0,
  webTasks: 0,
};
const MONEY = /\$|달러|원(?![가-힣])|USD|KRW|\d\.\d/;

describe('이번 주 사용량 퍼센트', () => {
  it('한도 대비 0~100 정수로 자른다', () => {
    expect(usagePercent(1.2, 3)).toBe(40);
    expect(usagePercent(3.4, 3)).toBe(100);
    expect(usagePercent(2.99, 3)).toBe(99);
    expect(usagePercent(-1, 3)).toBe(0);
    expect(usagePercent(Number.NaN, 3)).toBe(0);
    expect(usagePercent(Number.POSITIVE_INFINITY, 3)).toBe(0);
    expect(usagePercent(1, 0)).toBe(0);
  });
});

describe('한도 상수', () => {
  it('서버 주간 합산 기본값과 같다(주 [금액 가림])', () => {
    expect(WEEKLY_LIMIT_USD).toBe(1);
  });
});

const week = (aiUsd: number, kernelUsd = 0, sttUsd = 0, notesUsd = 0) => ({
  ...zero,
  totalUsd: aiUsd + kernelUsd + sttUsd + notesUsd,
  aiUsd,
  kernelUsd,
  sttUsd,
  notesUsd,
});

describe('큰 글자는 남은 양(D-259)', () => {
  it.each([
    [0, '이번 주 아직 안 썼어요', null],
    [0.37, '63% 남았어요', '37% 사용'],
    [0.99, '1% 남았어요', '99% 사용'],
    [1, '이번 주는 다 썼어요', null],
    [1.7, '이번 주는 다 썼어요', null],
  ])('쓴 %s → %s', (aiUsd, headline, used) => {
    expect(usageView(week(aiUsd))).toMatchObject({ headline, used });
  });
  it('막대는 대화+Kernel+받아쓰기+정리 합으로 채운다', () => {
    expect(usageView(week(0.2, 0.1, 0.3, 0.1))).toMatchObject({ percent: 70 });
  });
});

describe('이번 주 사용량 카드 표시', () => {
  it('읽는 중이면 비어 있는 자리만', () => {
    expect(usageView(undefined)).toEqual({ state: 'loading' });
  });
  it('모르면 회색 한 줄만', () => {
    expect(usageView(null)).toEqual({ state: 'unknown', note: '사용량을 불러오지 못했어요.' });
  });
  it('0%: 막대는 비고 줄은 모두 아직 안 씀', () => {
    expect(usageView(zero)).toEqual({
      state: 'ready',
      percent: 0,
      headline: '이번 주 아직 안 썼어요',
      used: null,
      note: '월요일 0시에 다시 열려요',
      rows: [
        { label: '대화·웹 작업', value: '아직 안 씀' },
        { label: '수업 받아쓰기', value: '아직 안 씀' },
        { label: '녹음 정리', value: '아직 안 씀' },
      ],
    });
  });
  it('37%: 큰 글자는 남은 양, 막대 폭(percent)은 쓴 양, 줄은 합산 한도 중 쓴 몫', () => {
    const v = usageView({ ...week(0.222, 0.037, 0.074, 0.037), sttSeconds: 38 * 60, webTasks: 2 });
    expect(v).toMatchObject({
      percent: 37,
      headline: '63% 남았어요',
      used: '37% 사용',
      rows: [
        { label: '대화·웹 작업', value: '25% 씀' },
        { label: '수업 받아쓰기', value: '7% 씀' },
        { label: '녹음 정리', value: '3% 씀' },
      ],
    });
  });
  it('100%: 막대는 꽉 차고 큰 글자는 다 썼어요(월요일 안내)', () => {
    const v = usageView(week(0.6, 0.1, 0.2, 0.1));
    expect(v).toMatchObject({
      percent: 100,
      headline: '이번 주는 다 썼어요',
      used: null,
      note: '월요일 0시에 다시 열려요',
      rows: [
        { label: '대화·웹 작업', value: '70% 씀' },
        { label: '수업 받아쓰기', value: '20% 씀' },
        { label: '녹음 정리', value: '10% 씀' },
      ],
    });
  });
  it('한도를 넘게 쓴 줄도 100%까지만', () => {
    const v = usageView(week(9, 0, 9, 9));
    expect(v).toMatchObject({
      rows: [{ value: '100% 씀' }, { value: '100% 씀' }, { value: '100% 씀' }],
    });
  });
  it('이상한 값(NaN·음수)은 0으로 보인다', () => {
    const v = usageView({
      totalUsd: Number.NaN,
      aiUsd: Number.NaN,
      kernelUsd: -1,
      sttUsd: Number.NaN,
      notesUsd: -5,
      sttSeconds: -5,
      webTasks: -1,
    });
    expect(v).toMatchObject({ percent: 0, headline: '이번 주 아직 안 썼어요' });
    if (v.state === 'ready') for (const r of v.rows) expect(r.value).toBe('아직 안 씀');
  });
  it('화면 문자열에 돈 액수가 없다', () => {
    const cases = [
      usageView(null),
      usageView(zero),
      usageView(week(0.5, 0.1, 0.2, 0.1)),
      usageView(week(9, 0, 9, 9)),
    ];
    for (const v of cases) {
      const text = JSON.stringify(v);
      expect(text).not.toMatch(MONEY);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { sttCostUsd } from '../../../../../../packages/shared/src/live-budget';
import { STUDENT_CAP_REPLY } from '../../../../../../packages/shared/src/templates/usage';
import { TESTER_LIMITS, usagePercent, usageView } from './usage';

const zero = { aiUsd: 0, sttSeconds: 0, notesUsd: 0, webTasks: 0 };
const MONEY = /\$|달러|원(?![가-힣])|USD|KRW|\d\.\d/;

describe('오늘 사용량 퍼센트', () => {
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
  it('워커 테스터 기본값과 같다(limits.ts·tasks-mode.ts)', () => {
    expect(TESTER_LIMITS).toMatchObject({ aiUsd: 3, webTasks: 6, sttUsd: 2, notesUsd: 2 });
  });
  it('받아쓰기 220분은 받아쓰기 한도 금액 안이고 230분은 넘는다(live-budget 환산)', () => {
    expect(TESTER_LIMITS.sttMinutes).toBe(220);
    expect(sttCostUsd(220 * 60)).toBeLessThanOrEqual(TESTER_LIMITS.sttUsd);
    expect(sttCostUsd(230 * 60)).toBeGreaterThan(TESTER_LIMITS.sttUsd);
  });
});

describe('큰 글자는 남은 양(D-259)', () => {
  it.each([
    [0, '오늘 아직 안 썼어요', null],
    [1.11, '63% 남았어요', '37% 사용'],
    [2.97, '1% 남았어요', '99% 사용'],
    [3, '오늘은 다 썼어요', null],
    [5, '오늘은 다 썼어요', null],
  ])('쓴 %s → %s', (aiUsd, headline, used) => {
    expect(usageView({ ...zero, aiUsd })).toMatchObject({ headline, used });
  });
});

describe('오늘 사용량 카드 표시', () => {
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
      headline: '오늘 아직 안 썼어요',
      used: null,
      note: '밤 12시에 다시 열려요',
      rows: [
        { label: '웹 작업', value: '6건 남음', sub: '아직 안 씀' },
        { label: '수업 받아쓰기', value: '220분 남음', sub: '아직 안 씀' },
        { label: '녹음 정리', value: '100% 남음', sub: '아직 안 씀' },
      ],
    });
  });
  it('37%: 큰 글자는 남은 양, 막대 폭(percent)은 쓴 양, 줄은 남은 양 + 작게 쓴 양', () => {
    const v = usageView({ aiUsd: 1.11, sttSeconds: 38 * 60 + 20, notesUsd: 0.3, webTasks: 2 });
    expect(v).toMatchObject({
      percent: 37,
      headline: '63% 남았어요',
      used: '37% 사용',
      rows: [
        { label: '웹 작업', value: '4건 남음', sub: '6건 중 2건 씀' },
        { label: '수업 받아쓰기', value: '182분 남음', sub: '220분 중 38분 씀' },
        { label: '녹음 정리', value: '85% 남음', sub: '15% 씀' },
      ],
    });
  });
  it('100%: 막대는 꽉 차고 다 쓴 줄은 다 씀(서버 문구와 같은 시각 안내)', () => {
    const v = usageView({ aiUsd: 3.2, sttSeconds: 142 * 60, notesUsd: 1.28, webTasks: 6 });
    expect(v).toMatchObject({
      percent: 100,
      headline: '오늘은 다 썼어요',
      used: null,
      note: '밤 12시에 다시 열려요',
      rows: [
        { label: '웹 작업', value: '다 씀', sub: '6건 모두 씀' },
        { label: '수업 받아쓰기', value: '78분 남음', sub: '220분 중 142분 씀' },
        { label: '녹음 정리', value: '36% 남음', sub: '64% 씀' },
      ],
    });
    expect(STUDENT_CAP_REPLY).toContain('밤 12시에 다시 열려요');
  });
  it('한도를 넘게 쓴 줄도 다 씀(음수 남음 없음)', () => {
    const v = usageView({ aiUsd: 9, sttSeconds: 99999, notesUsd: 9, webTasks: 9 });
    expect(v).toMatchObject({
      rows: [
        { value: '다 씀', sub: '6건 모두 씀' },
        { value: '다 씀', sub: '220분 모두 씀' },
        { value: '다 씀', sub: '100% 씀' },
      ],
    });
  });
  it('이상한 값(NaN·음수)은 0으로 보인다', () => {
    const v = usageView({ aiUsd: Number.NaN, sttSeconds: -5, notesUsd: Number.NaN, webTasks: -1 });
    expect(v).toMatchObject({ percent: 0, headline: '오늘 아직 안 썼어요' });
    if (v.state === 'ready') for (const r of v.rows) expect(r.sub).toBe('아직 안 씀');
  });
  it('화면 문자열에 돈 액수가 없다', () => {
    const cases = [
      usageView(null),
      usageView(zero),
      usageView({ aiUsd: 2.5, sttSeconds: 9000, notesUsd: 1.7, webTasks: 6 }),
      usageView({ aiUsd: 9, sttSeconds: 99999, notesUsd: 9, webTasks: 9 }),
    ];
    for (const v of cases) {
      const text = JSON.stringify(v);
      expect(text).not.toMatch(MONEY);
    }
  });
});

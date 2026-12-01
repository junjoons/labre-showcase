import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  showWelcomeWait,
  stepWelcomeWait,
  WELCOME_WAIT_MS,
  WELCOME_WAIT_START,
  welcomeWaitLeft,
  welcomeWaitOn,
} from './welcomeWait';

describe('첫 대화가 비어 있을 때 입력 중 점(D-250)', () => {
  it('최대 8초', () => {
    expect(WELCOME_WAIT_MS).toBe(8000);
  });
  it('대화를 읽기 전에는 점이 없다', () => {
    const w = stepWelcomeWait(WELCOME_WAIT_START, null, 1000);
    expect(showWelcomeWait(w, 1000)).toBe(false);
  });
  it('메시지가 0건으로 읽히면 그때부터 점을 보인다', () => {
    const w = stepWelcomeWait(WELCOME_WAIT_START, 0, 1000);
    expect(showWelcomeWait(w, 1000)).toBe(true);
    expect(showWelcomeWait(w, 1000 + 7999)).toBe(true);
    expect(welcomeWaitLeft(w, 3000)).toBe(6000);
  });
  it('8초가 지나도 메시지가 없으면 점을 지우고 다시 보이지 않는다', () => {
    let w = stepWelcomeWait(WELCOME_WAIT_START, 0, 1000);
    expect(showWelcomeWait(w, 1000 + WELCOME_WAIT_MS)).toBe(false);
    w = stepWelcomeWait(w, 0, 1000 + WELCOME_WAIT_MS);
    expect(w.over).toBe(true);
    // 그 뒤에 다시 0건으로 읽혀도(다시 붙기) 점은 돌아오지 않는다
    w = stepWelcomeWait(w, 0, 50_000);
    expect(showWelcomeWait(w, 50_000)).toBe(false);
    expect(welcomeWaitLeft(w, 50_000)).toBe(0);
  });
  it('메시지가 오면 바로 점이 사라지고 그 메시지가 보인다', () => {
    let w = stepWelcomeWait(WELCOME_WAIT_START, 0, 1000);
    w = stepWelcomeWait(w, 1, 3000);
    expect(showWelcomeWait(w, 3000)).toBe(false);
    expect(w.over).toBe(true);
  });
  it('이미 대화가 있는 계정은 점을 보이지 않는다', () => {
    const w = stepWelcomeWait(WELCOME_WAIT_START, 12, 1000);
    expect(showWelcomeWait(w, 1000)).toBe(false);
  });
  it('대화 화면은 실계정(Supabase)에서만 이 점을 서버 입력 중과 함께 쓰고, 목 모드 INITIAL은 그대로', () => {
    const src = readFileSync(fileURLToPath(new URL('./ChatScreen.tsx', import.meta.url)), 'utf8');
    expect(src).toContain(
      'useWelcomeWait(welcomeWaitOn(live !== null, qa !== null, demoState), snap)',
    );
    expect(src).toContain('const demoState = useDemoState()');
    expect(src).toMatch(/const typing = .*\|\| welcomeWait/);
    expect(src).toContain(': INITIAL,');
  });
});

describe('체험 계정에는 입력 중 점을 보이지 않는다(D-253)', () => {
  it('체험 계정: 점 없음(워커가 체험 학생에게는 인사를 보내지 않는다)', () => {
    expect(welcomeWaitOn(true, false, true)).toBe(false);
  });
  it('실계정 빈 대화: 점', () => {
    expect(welcomeWaitOn(true, false, false)).toBe(true);
  });
  it('체험 여부를 읽기 전(null): 점 없음, 켜졌다 꺼지지 않게', () => {
    expect(welcomeWaitOn(true, false, null)).toBe(false);
  });
  it('목 모드·QA 대화에서는 그대로 끈다', () => {
    expect(welcomeWaitOn(false, false, false)).toBe(false);
    expect(welcomeWaitOn(true, true, false)).toBe(false);
  });
  it('useDemoState는 읽기 전 null, useDemo는 그 값이 true일 때만 true', () => {
    const src = readFileSync(
      fileURLToPath(new URL('../../data/useDemo.ts', import.meta.url)),
      'utf8',
    );
    expect(src).toContain('useState<boolean | null>(null)');
    expect(src).toContain('useDemoState() === true');
  });
});

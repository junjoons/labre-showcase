import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { NIGHT_BLOCK } from '../../../../../packages/shared/src/notify-policy';
import { resolveRoute } from '../nav/routes';
import {
  NOTIFY_ALLOWED,
  NOTIFY_CHECKS,
  NOTIFY_DENIED,
  ONBOARDING_STEPS,
  ONBOARDING_TOTAL,
  profileChoice,
  stepNumber,
} from './onboardingModel';
import { readOnboardingDone, writeOnboardingDone, type KeyValueStore } from './onboardingStore';

const at = (f: string) => fileURLToPath(new URL(f, import.meta.url));
const read = (f: string) => readFileSync(at(f), 'utf8');

describe('온보딩 단계(D-250)', () => {
  it('시작 > 학과·학년 > 알림, 세 단계. 학교 계정 입력 단계는 없다', () => {
    expect([...ONBOARDING_STEPS]).toEqual([
      '/onboarding',
      '/onboarding/department',
      '/onboarding/notify',
    ]);
    expect(ONBOARDING_TOTAL).toBe(3);
    expect(ONBOARDING_STEPS as readonly string[]).not.toContain('/onboarding/connect');
    for (const s of ONBOARDING_STEPS) expect(resolveRoute(s)?.kind).toBe('outside');
  });
  it('진행 표시는 실제 단계 수와 맞다(1/3, 2/3, 3/3)', () => {
    expect(ONBOARDING_STEPS.map(stepNumber)).toEqual([1, 2, 3]);
    expect(read('./HeaderProgress.tsx')).toContain('total={ONBOARDING_TOTAL}');
    expect(read('./Start.tsx')).toContain("stepNumber('/onboarding')");
    expect(read('./Start.tsx')).toContain('total={ONBOARDING_TOTAL}');
    expect(read('./Department.tsx')).toContain("stepNumber('/onboarding/department')");
    expect(read('./Notify.tsx')).toContain("stepNumber('/onboarding/notify')");
  });
  it('다음 단계로 가는 주소가 단계 표를 따른다', () => {
    expect(read('../../app/onboarding/index.tsx')).toContain(
      "router.push('/onboarding/department')",
    );
    expect(read('../../app/onboarding/department.tsx')).toContain(
      "router.push('/onboarding/notify')",
    );
  });
  it('학교 계정 아이디·비밀번호를 받고 버리던 화면은 없다', () => {
    expect(existsSync(at('./Connect.tsx'))).toBe(false);
    expect(existsSync(at('../../app/onboarding/connect.tsx'))).toBe(false);
    for (const f of [
      './Start.tsx',
      './Department.tsx',
      './Notify.tsx',
      '../../app/onboarding/index.tsx',
    ])
      expect(read(f)).not.toMatch(/SecureLoginCard|비밀번호를 입력/);
  });
  it('연결 단계 주소는 라우트 표에서도 빠졌다(기기에는 단계 위치가 저장되지 않아 중간 사용자는 시작부터 다시 연다)', () => {
    expect(resolveRoute('/onboarding/connect')).toBeNull();
    expect(read('../../app/_layout.tsx')).not.toContain('onboarding/connect');
  });
  it('체험 모드 입구는 시작 화면으로 옮겼다', () => {
    expect(read('./Start.tsx')).toContain('DEMO.link');
    expect(read('../../app/onboarding/index.tsx')).toContain('startDemoFlow');
  });
});

describe('기기에 남은 온보딩 값 이행', () => {
  const store = (v?: unknown): KeyValueStore => {
    const saved: Record<string, unknown> = v === undefined ? {} : { 'labre.onboardingDone': v };
    return { get: (k) => saved[k], set: (x) => void Object.assign(saved, x) };
  };
  it('저장된 값은 완료 여부 하나뿐이라 단계를 빼도 그대로 읽힌다', () => {
    expect(readOnboardingDone(store('1'))).toBe(true);
    expect(readOnboardingDone(store('0'))).toBe(false);
    expect(readOnboardingDone(store())).toBe(false);
    const s = store('0');
    writeOnboardingDone(s, true);
    expect(readOnboardingDone(s)).toBe(true);
  });
});

describe('학과·학년 저장값', () => {
  it('고른 값만 보낸다. 학년 인덱스 0은 1학년', () => {
    expect(profileChoice('전자공학부', 1)).toEqual({ department: '전자공학부', grade: 2 });
    expect(profileChoice('', 0)).toEqual({ grade: 1 });
    expect(profileChoice('전자공학부', -1)).toEqual({ department: '전자공학부' });
  });
  it('아무것도 고르지 않으면 저장하지 않는다(대체값을 만들지 않는다)', () => {
    expect(profileChoice('', -1)).toBeNull();
    expect(profileChoice('  ', -1)).toBeNull();
  });
  it('학과는 처음부터 골라져 있지 않고, 관심 항목 입력은 없다', () => {
    const d = read('./Department.tsx');
    expect(d).not.toContain('DEPARTMENTS[0]');
    expect(d).not.toContain('관심 항목');
    expect(d).not.toContain('나중에 설정에서 켤 수 있어요');
    expect(read('../../app/onboarding/department.tsx')).toContain('saveProfile');
  });
});

describe('알림 안내 문구(D-250)', () => {
  const all = [...NOTIFY_CHECKS, NOTIFY_DENIED].join('\n');
  it('설정에 없는 알림 스위치를 가리키지 않고 iOS 설정으로 안내한다', () => {
    expect(all).not.toContain('설정 › 알림');
    expect(NOTIFY_DENIED).toContain('iPhone 설정');
  });
  it('야간 차단 문구는 실제 정책과 맞을 때만', () => {
    const anyNight = Object.values(NIGHT_BLOCK).some(Boolean);
    expect(anyNight).toBe(false);
    expect(all).not.toMatch(/밤 9시|아침 8시|21시|8시 제외/);
  });
  it('발송 경로에 걸리지 않은 주 5건 예산은 약속하지 않는다', () => {
    expect(all).not.toContain('주 5건');
  });
  it('허용 뒤 문구는 보내지 않는 월요일 브리핑을 약속하지 않고, 마지막 단계는 3/3과 겹쳐 뺀다(D-253)', () => {
    const n = read('./Notify.tsx');
    expect(NOTIFY_ALLOWED).toBe('알림을 켰어요.');
    expect(n).toContain('NOTIFY_ALLOWED');
    expect(n).not.toMatch(/브리핑|월요일|8시 30분/);
    expect(n).not.toContain('마지막 단계');
  });
  it('시작 화면에 비밀번호 안내가 없다(HY-ON 입력 단계가 없어졌다, D-253)', () => {
    const s = read('./Start.tsx');
    expect(s).not.toContain('LOCK_NOTE');
    expect(s).not.toContain('비밀번호');
  });
  it('Notify 화면이 이 문구를 쓴다', () => {
    const n = read('./Notify.tsx');
    expect(n).toContain('NOTIFY_CHECKS');
    expect(n).toContain('NOTIFY_DENIED');
    expect(n).not.toContain('설정 › 알림');
  });
});

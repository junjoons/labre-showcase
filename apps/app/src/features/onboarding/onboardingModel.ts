// 온보딩 단계와 문구(D-250). 학교 계정 입력 단계는 값을 버리고 있어 뺐다(연결은 설정 › 금고와 첫 대화에서).
export const ONBOARDING_STEPS = [
  '/onboarding',
  '/onboarding/department',
  '/onboarding/notify',
] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];
export const ONBOARDING_TOTAL = ONBOARDING_STEPS.length;

/** 진행 표시의 n(1부터) */
export const stepNumber = (s: OnboardingStep) => ONBOARDING_STEPS.indexOf(s) + 1;

/** 학과·학년 화면에서 고른 값만 profiles에 보낸다. gradeIndex -1은 고르지 않음. 둘 다 없으면 null */
export function profileChoice(
  department: string,
  gradeIndex: number,
): { department?: string; grade?: number } | null {
  const d = department.trim();
  const out = {
    ...(d ? { department: d } : {}),
    ...(gradeIndex >= 0 ? { grade: gradeIndex + 1 } : {}),
  };
  return Object.keys(out).length ? out : null;
}

/**
 * 알림 화면 약속. 서버가 실제로 하는 것만 쓴다: 마감 전날 18:00 푸시(worker notify d1SendAt), 기한 변경 알림.
 * 야간 차단(NIGHT_BLOCK)은 지금 모든 분류가 꺼져 있고, 주 5건 예산(planNotifications)은 발송 경로에 걸려 있지 않아 쓰지 않는다.
 */
export const NOTIFY_CHECKS = ['마감 하루 전 18시에 한 번', '일정이 바뀌면 바로'] as const;

/** 알림을 허용했을 때. 월요일 브리핑은 보내는 코드가 없어 약속하지 않는다(D-253). */
export const NOTIFY_ALLOWED = '알림을 켰어요.';

/** 알림을 거절했을 때. 앱 설정에는 알림 스위치가 없어 iOS 설정으로 안내한다. */
export const NOTIFY_DENIED =
  '나중에 iPhone 설정 앱에서 Labre 알림을 켤 수 있어요. 그동안은 앱을 열면 이번 주 마감을 볼 수 있어요.';

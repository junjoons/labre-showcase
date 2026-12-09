// QA 빌드(EXPO_PUBLIC_QA=1) 전용 장면 읽기(D-257). 일반 번들에는 들어가지 않는다:
// 부르는 쪽(_layout, SettingsScreen, Start)이 `process.env.EXPO_PUBLIC_QA === '1' ? require(...) : null` 정적 분기로만 연다.
// 가짜 값만 쓴다(실제 비밀번호·서버 주소 없음).
//   -qaUsage 0|37|100|unknown  설정 '이번 주 사용량' 카드의 퍼센트 상태(unknown은 못 불러옴)
//   -qaSignedOut 1             로그인 화면(세션 없음)으로 연다. 함께 -qaRoute /sign-in
//   -qaSheet erase|demo        눌러야 열리는 시트를 연 채로 연다(erase: 설정 '내 데이터 모두 삭제', demo: 온보딩 체험 확인)
import type { UsageWeek } from '../data/types';
import { WEEKLY_LIMIT_USD } from '../features/settings/sections/usage';

type Get = (key: string) => unknown;

/** undefined면 목 기본 사용량을 그대로 둔다. */
export function readQaUsage(get: Get): UsageWeek | null | undefined {
  const v = get('qaUsage');
  if (v === 'unknown') return null;
  const n = Number(v);
  if (v === undefined || v === null || v === '' || !Number.isFinite(n) || n < 0 || n > 100)
    return undefined;
  // 합산 한도(주 [금액 가림])의 n%를 대화 60·Kernel 10·받아쓰기 20·정리 10으로 나눠 쓴 모습.
  const w = (n / 100) * WEEKLY_LIMIT_USD;
  return {
    totalUsd: w,
    aiUsd: w * 0.6,
    kernelUsd: w * 0.1,
    sttUsd: w * 0.2,
    notesUsd: w * 0.1,
    sttSeconds: Math.round(w * 0.2 * 60 * 100),
    webTasks: Math.round((6 * n) / 100),
  };
}

export function readQaSignedOut(get: Get): boolean {
  return String(get('qaSignedOut')) === '1';
}

export function readQaSheet(get: Get): 'erase' | 'demo' | null {
  const v = get('qaSheet');
  return v === 'erase' || v === 'demo' ? v : null;
}

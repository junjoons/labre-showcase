// QA 빌드(EXPO_PUBLIC_QA=1) 전용 장면 읽기(D-257). 일반 번들에는 들어가지 않는다:
// 부르는 쪽(_layout, SettingsScreen, Start)이 `process.env.EXPO_PUBLIC_QA === '1' ? require(...) : null` 정적 분기로만 연다.
// 가짜 값만 쓴다(실제 비밀번호·서버 주소 없음).
//   -qaUsage 0|37|100|unknown  설정 '오늘 사용량' 카드의 퍼센트 상태(unknown은 못 불러옴)
//   -qaSignedOut 1             로그인 화면(세션 없음)으로 연다. 함께 -qaRoute /sign-in
//   -qaSheet erase|demo        눌러야 열리는 시트를 연 채로 연다(erase: 설정 '내 데이터 모두 삭제', demo: 온보딩 체험 확인)
import type { UsageToday } from '../data/types';
import { TESTER_LIMITS } from '../features/settings/sections/usage';

type Get = (key: string) => unknown;

/** undefined면 목 기본 사용량을 그대로 둔다. */
export function readQaUsage(get: Get): UsageToday | null | undefined {
  const v = get('qaUsage');
  if (v === 'unknown') return null;
  const n = Number(v);
  if (v === undefined || v === null || v === '' || !Number.isFinite(n) || n < 0 || n > 100)
    return undefined;
  return {
    aiUsd: (TESTER_LIMITS.aiUsd * n) / 100,
    sttSeconds: Math.round((TESTER_LIMITS.sttMinutes * 60 * n) / 100),
    notesUsd: (TESTER_LIMITS.notesUsd * n) / 100,
    webTasks: Math.round((TESTER_LIMITS.webTasks * n) / 100),
  };
}

export function readQaSignedOut(get: Get): boolean {
  return String(get('qaSignedOut')) === '1';
}

export function readQaSheet(get: Get): 'erase' | 'demo' | null {
  const v = get('qaSheet');
  return v === 'erase' || v === 'demo' ? v : null;
}

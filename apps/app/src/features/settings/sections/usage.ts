import type { UsageToday } from '../../../data/types';

/**
 * 테스터 하루 한도(분모). 서버 설정(워커 환경 값)에만 있어 앱이 읽을 수 없으므로 기본값을 박아 둔다.
 * 워커 services/worker/src/runtime/limits.ts·tasks-mode.ts 기본값과 같아야 한다. 서버에서 한도를 바꾸면 여기도 고친다.
 * 주인 계정은 한도가 더 커서 퍼센트가 실제보다 높게 보인다(DECISIONS 'D-252').
 * sttMinutes: 받아쓰기 [금액 가림]를 packages/shared/src/live-budget.ts 단가(분당 [금액 가림], [금액 가림]/달러, 여유 1.2)로 환산한 222분을 10분 단위로 내린 값.
 */
export const TESTER_LIMITS = {
  aiUsd: 3,
  webTasks: 6,
  sttUsd: 2,
  sttMinutes: 220,
  notesUsd: 2,
} as const;

const RESET_NOTE = '밤 12시에 다시 열려요';
const UNKNOWN_NOTE = '사용량을 불러오지 못했어요.';

const safe = (v: number): number => (Number.isFinite(v) && v > 0 ? v : 0);

/** 한도 대비 퍼센트. 0~100 정수(내림: 100%는 실제로 막힐 때만). */
export function usagePercent(used: number, limit: number): number {
  if (!(limit > 0)) return 0;
  // 0.42/3*100 = 13.999… 같은 부동소수 오차는 내림 전에 걷어 낸다.
  return Math.min(100, Math.floor(Number(((safe(used) / limit) * 100).toFixed(6))));
}

/** 한도별 한 줄: 이름, 오른쪽 큰 값(남은 양), 이름 아래 작은 회색(쓴 양). */
export type UsageRow = { label: string; value: string; sub: string };

export type UsageView =
  | { state: 'loading' }
  | { state: 'unknown'; note: string }
  | {
      state: 'ready';
      /** 쓴 퍼센트. 막대는 이만큼 채운다(다 쓰면 꽉 참). */
      percent: number;
      /** 큰 글자: 남은 양 */
      headline: string;
      /** 오른쪽 작은 회색 쓴 양. 0%·100%에서는 큰 글자가 이미 말하므로 없다. */
      used: string | null;
      note: string;
      rows: UsageRow[];
    };

/** 개수로 세는 한도 줄(웹 작업 건, 받아쓰기 분). */
function countRow(label: string, used: number, total: number, unit: string): UsageRow {
  const rest = Math.max(0, total - used);
  return {
    label,
    value: rest === 0 ? '다 씀' : `${rest}${unit} 남음`,
    sub:
      used === 0
        ? '아직 안 씀'
        : rest === 0
          ? `${total}${unit} 모두 씀`
          : `${total}${unit} 중 ${used}${unit} 씀`,
  };
}

/**
 * 설정 맨 위 '오늘 사용량' 카드(D-259 시안). 큰 글자와 줄 오른쪽 값은 남은 양, 막대와 작은 회색 글자는 쓴 양이다.
 * 막대는 실제로 대화가 막히는 하루 AI 한도 하나만 기준으로 하고, 나머지 한도는 합치지 않고 한 줄씩 보인다.
 * 돈 액수는 보이지 않는다. undefined는 읽는 중, null은 모름.
 */
export function usageView(u: UsageToday | null | undefined): UsageView {
  if (u === undefined) return { state: 'loading' };
  if (u === null) return { state: 'unknown', note: UNKNOWN_NOTE };
  const percent = usagePercent(u.aiUsd, TESTER_LIMITS.aiUsd);
  const notes = usagePercent(u.notesUsd, TESTER_LIMITS.notesUsd);
  const partial = percent > 0 && percent < 100;
  return {
    state: 'ready',
    percent,
    headline:
      percent === 0
        ? '오늘 아직 안 썼어요'
        : percent >= 100
          ? '오늘은 다 썼어요'
          : `${100 - percent}% 남았어요`,
    used: partial ? `${percent}% 사용` : null,
    note: RESET_NOTE,
    rows: [
      countRow('웹 작업', Math.floor(safe(u.webTasks)), TESTER_LIMITS.webTasks, '건'),
      countRow(
        '수업 받아쓰기',
        Math.round(safe(u.sttSeconds) / 60),
        TESTER_LIMITS.sttMinutes,
        '분',
      ),
      {
        label: '녹음 정리',
        value: notes >= 100 ? '다 씀' : `${100 - notes}% 남음`,
        sub: notes === 0 ? '아직 안 씀' : `${notes}% 씀`,
      },
    ],
  };
}

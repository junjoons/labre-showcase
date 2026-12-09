import type { UsageWeek } from '../../../data/types';

/**
 * 테스터 주간 합산 한도(분모, 달러). 대화+Kernel+받아쓰기+정리를 합쳐 주 [금액 가림], 월요일 0시(서울)에 새로 시작한다.
 * 서버 설정(워커 환경 값)에만 있어 앱이 읽을 수 없으므로 기본값을 박아 둔다.
 * 서버 services/worker/src/runtime/limits.ts·tester-window.ts 기본값(LABRE_TESTER_WEEKLY_USD)과 같아야 한다.
 * 서버에서 사람별로 한도를 올려 받은 사람은 앱이 모르므로 퍼센트가 실제보다 높게 보인다(DECISIONS 'D-252').
 */
export const WEEKLY_LIMIT_USD = 1;

const RESET_NOTE = '월요일 0시에 다시 열려요';
const UNKNOWN_NOTE = '사용량을 불러오지 못했어요.';

const safe = (v: number): number => (Number.isFinite(v) && v > 0 ? v : 0);

/** 한도 대비 퍼센트. 0~100 정수(내림: 100%는 실제로 막힐 때만). */
export function usagePercent(used: number, limit: number): number {
  if (!(limit > 0)) return 0;
  // 0.42/3*100 = 13.999… 같은 부동소수 오차는 내림 전에 걷어 낸다.
  return Math.min(100, Math.floor(Number(((safe(used) / limit) * 100).toFixed(6))));
}

/** 쓴 몫 한 줄: 이름, 오른쪽 값(한도의 몇 퍼센트를 썼는지). */
export type UsageRow = { label: string; value: string };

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

/** 한도 대비 쓴 몫 한 줄. 0이면 '아직 안 씀'. */
function shareRow(label: string, usd: number): UsageRow {
  const pct = usagePercent(usd, WEEKLY_LIMIT_USD);
  return { label, value: pct === 0 ? '아직 안 씀' : `${pct}% 씀` };
}

/**
 * 설정 맨 위 '이번 주 사용량' 카드(D-259 시안, D-596 주간). 큰 글자는 남은 양, 막대와 작은 회색 글자는 쓴 양이다.
 * 막대는 서버가 실제로 막는 주간 합산 한도(대화+Kernel+받아쓰기+정리) 하나만 기준으로 한다.
 * 아래 세 줄은 한도별 남은 양이 아니라 합산 한도 중 그 항목이 쓴 몫이다. 돈 액수는 보이지 않는다. undefined는 읽는 중, null은 모름.
 */
export function usageView(u: UsageWeek | null | undefined): UsageView {
  if (u === undefined) return { state: 'loading' };
  if (u === null) return { state: 'unknown', note: UNKNOWN_NOTE };
  const percent = usagePercent(u.totalUsd, WEEKLY_LIMIT_USD);
  const partial = percent > 0 && percent < 100;
  return {
    state: 'ready',
    percent,
    headline:
      percent === 0
        ? '이번 주 아직 안 썼어요'
        : percent >= 100
          ? '이번 주는 다 썼어요'
          : `${100 - percent}% 남았어요`,
    used: partial ? `${percent}% 사용` : null,
    note: RESET_NOTE,
    rows: [
      shareRow('대화·웹 작업', safe(u.aiUsd) + safe(u.kernelUsd)),
      shareRow('수업 받아쓰기', u.sttUsd),
      shareRow('녹음 정리', u.notesUsd),
    ],
  };
}

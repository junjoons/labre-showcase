// 학생이 말한 상대 날짜(오늘·내일·다음 주 화요일)를 서울 기준 실제 날짜로 바꾼다(D-50).
// 모델은 날짜를 계산하지 않고 이 말을 그대로 넘긴다. 주는 월요일에 시작한다(weekStart와 같다).
import { seoulYmd, weekStart } from './seoul';

const DAY_MS = 86400_000;
const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];
const OFFSETS: Record<string, number> = { 오늘: 0, 내일: 1, 모레: 2, 글피: 3, 어제: -1, 그제: -2 };
const WEEKS: Record<string, { n: number; label: string }> = {
  이번: { n: 0, label: '이번 주' },
  다음: { n: 1, label: '다음 주' },
  담: { n: 1, label: '다음 주' },
  다다음: { n: 2, label: '다다음 주' },
  지난: { n: -1, label: '지난주' },
  저번: { n: -1, label: '지난주' },
};
const WEEKDAY_EXPR = /^(이번|다다음|다음|담|지난|저번)?(?:주)?([월화수목금토일])(?:요일)?$/;

export interface ResolvedDay {
  /** 템플릿에 쓰는 정규화한 말(예: 다음 주 화요일) */
  label: string;
  /** 서울 기준 YYYY-MM-DD */
  ymd: string;
}

function addDays(ymd: string, n: number): string {
  return new Date(Date.parse(`${ymd}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** 상대 날짜 말을 실제 날짜로. 모르는 말이면 null(모델이 쓴 숫자 날짜도 받지 않는다) */
export function resolveDay(expr: string, now: Date): ResolvedDay | null {
  const key = expr.normalize('NFC').replace(/\s+/g, '');
  const today = seoulYmd(now);
  const offset = OFFSETS[key === '그저께' ? '그제' : key];
  if (offset !== undefined)
    return { label: key === '그저께' ? '그제' : key, ymd: addDays(today, offset) };
  const m = WEEKDAY_EXPR.exec(key);
  if (!m) return null;
  const idx = WEEKDAYS.indexOf(m[2] as string);
  const name = `${m[2]}요일`;
  if (m[1]) {
    const week = WEEKS[m[1]] as { n: number; label: string };
    return { label: `${week.label} ${name}`, ymd: addDays(weekStart(now), week.n * 7 + idx) };
  }
  // 요일만: 오늘부터 처음 오는 그 요일(오늘 포함)
  const todayIdx = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  return { label: name, ymd: addDays(today, (idx - todayIdx + 7) % 7) };
}

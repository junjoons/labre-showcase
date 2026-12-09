// D-541 발걸음 줄의 글 함수(순수). 줄에는 표의 글·고정 글·숫자 글만 나온다. 입력 문자열은 절대 되돌리지 않는다.
import { elapsedText } from '../cards/taskCardModel';

export interface StepTag {
  text: string;
  tone: 'chk' | 'chg' | 'ds';
}

/** 기다림 보조 글. ended는 기다림이 끝난 뒤인지. 모르는 키는 글 없음. */
export function waitReasonText(label: string | null | undefined, ended: boolean): string | null {
  if (label === 'wait.background_read') return ended ? '학교 사이트 느림' : '학교 사이트가 느려요';
  if (label === 'wait.task') return ended ? '작업 진행' : '작업이 돌고 있어요';
  return null;
}

const LOGIN_LABELS: ReadonlySet<string> = new Set([
  'blocked.login_required',
  'blocked.bad_password',
  'blocked.no_login_saved',
]);

/** 막힘 딱지. 승인 기다림은 '승인 필요', 학교 로그인 문제는 '학교 로그인 필요', 비밀번호가 안 맞으면 '비밀번호 확인'. */
export function blockedTag(
  label: string | null | undefined,
  blockedState: string | null | undefined,
): StepTag {
  if (blockedState === 'waiting_approval') return { text: '승인 필요', tone: 'chk' };
  if (blockedState === 'waiting_student') {
    if (label === 'blocked.bad_password') return { text: '비밀번호 확인', tone: 'chg' };
    return typeof label === 'string' && LOGIN_LABELS.has(label)
      ? { text: '학교 로그인 필요', tone: 'chg' }
      : { text: '직접 필요', tone: 'chg' };
  }
  return { text: '확인 필요', tone: 'chg' };
}

/** 실패 딱지. refused·error에서 강의자료 열기만 따로 말한다. */
export function failTag(
  label: string | null | undefined,
  resultState: string | null | undefined,
): StepTag {
  if ((resultState === 'refused' || resultState === 'error') && label === 'open_lms') {
    return { text: '열지 못함', tone: 'ds' };
  }
  return { text: '하지 못함', tone: 'ds' };
}

/** 건수 글. 정수면 'N건', 비었으면 '결과 없음', 아니면 빈 글. */
export function countText(
  n: number | null | undefined,
  resultState: string | null | undefined,
): string {
  if (typeof n === 'number' && Number.isSafeInteger(n) && n >= 0) return `${n}건`;
  if (resultState === 'empty') return '결과 없음';
  return '';
}

/** 진행 중 시간 글: 기존 elapsedText 그대로. */
export function runningText(sec: number): string {
  return elapsedText(sec);
}

/** 걸린 시간 글. 소수 내림, 음수·NaN은 0, 1시간 이상은 초를 버린다. */
export function durationText(sec: number): string {
  const s = Number.isFinite(sec) ? Math.max(0, Math.floor(sec)) : 0;
  if (s < 60) return `${s}초`;
  if (s < 3600) {
    const m = Math.floor(s / 60);
    const r = s % 60;
    return r === 0 ? `${m}분` : `${m}분 ${r}초`;
  }
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return m === 0 ? `${h}시간` : `${h}시간 ${m}분`;
}

export function finishedText(sec: number): string {
  return `${durationText(sec)} 만에 끝남`;
}

export function waitedText(sec: number): string {
  return durationText(sec);
}

// 수업 녹음 받아쓰기 상태 말풍선(D-215). 워커가 녹음 상태가 바뀔 때 모델 없이 올리는 한 줄이다.
// 과목·길이는 DB 값(recordings.course_name, ffprobe로 잰 duration_ms)만 쓴다. 받아쓰기만 끝난 때는 말하지 않는다
// (정리가 끝났다는 말풍선은 D-217 정리 일이 올린다: lectureReadyReply).
import { alertCourse } from './alerts';
import { formatDay } from '../date/seoul';
import { escapeMarkdown } from './answers';
import type { PushText } from './push';
import { DEBUG_PREFIX } from './usage';

/** 과목 이름 앞머리(코드·학기 접두를 뗀 것). 없으면 빈 글 */
const subject = (course: string | null | undefined): string => {
  const name = course?.trim();
  return name ? `${escapeMarkdown(alertCourse(name))} ` : '';
};

/** 녹음 길이: 1시간 5분, 12분, 1분 30초, 45초 */
export function recordingLength(ms: number): string {
  const total = Math.max(0, Math.round((Number.isFinite(ms) ? ms : 0) / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return m > 0 ? `${h}시간 ${m}분` : `${h}시간`;
  if (m > 0) return m < 10 && s > 0 ? `${m}분 ${s}초` : `${m}분`;
  return `${s}초`;
}

/** 오늘 받아쓰기 한도(학생 하루·워커 하루)에 걸려 다음 날로 미뤘을 때 */
export function sttDailyCapReply(course: string | null): string {
  const head = subject(course);
  return `${head ? `${head}녹음은 ` : ''}오늘 받아쓰기 한도를 다 써서 내일 이어서 할게요.`;
}

/** 이번 주 합산 한도(대화·웹 작업·받아쓰기·정리)에 걸려 월요일로 미뤘을 때(D-594) */
export function sttWeeklyCapReply(course: string | null): string {
  const head = subject(course);
  return `${head ? `${head}녹음은 ` : ''}이번 주 사용량을 다 써서 월요일에 이어서 할게요.`;
}

/** 2분보다 짧아 받아쓰기·정리를 하지 않았을 때 */
export function recordingShortReply(course: string | null, durationMs: number): string {
  return `${subject(course)}${recordingLength(durationMs)} 녹음은 2분보다 짧아서 정리하지 않았어요.`;
}

/** 받아쓰기 결과에 말소리가 없을 때 */
export function recordingEmptyReply(course: string | null): string {
  return `${subject(course)}녹음에서 말소리를 찾지 못했어요.`;
}

/** 올린 조각의 바이트·디코딩이 틀렸을 때(앱이 다시 올린다) */
export function recordingFileReply(course: string | null): string {
  return `${subject(course)}녹음 파일을 읽지 못했어요. 녹음은 폰에 그대로 있으니 다시 올려 주세요.`;
}

/** 받아쓰기 업체가 실패했고 다시 해도 안 됐을 때 */
export function recordingFailedReply(course: string | null): string {
  return `${subject(course)}녹음을 받아쓰지 못했어요. 몇 번 다시 해 봤는데 안 됐어요. 녹음은 폰에 그대로 있어요.`;
}

/** 받아쓰기 포인트가 떨어졌거나 누적 상한에 닿아 전체가 멈췄을 때(학생에게) */
export const STT_PAUSED_REPLY = '받아쓰기가 잠시 멈췄어요. 다시 되면 이어서 할게요.';

/** 받아쓰기 운영 알림 사유 코드 */
export type SttOperatorReason = 'points_exhausted' | 'total_cap';

const STT_OPERATOR_MESSAGE: Record<SttOperatorReason, string> = {
  points_exhausted: '받아쓰기 업체 포인트가 떨어진 것 같아 수업 녹음 받아쓰기를 모두 멈췄어요',
  total_cap: '받아쓰기 누적 사용 상한에 닿아서 새 녹음 받아쓰기를 미뤄 뒀어요',
};

/** 주인(운영자) 푸시(D-650). 학생·과목 없음 */
export function sttOperatorPush(reason: SttOperatorReason): PushText {
  return {
    title: 'Labre 운영',
    body: `${DEBUG_PREFIX}${STT_OPERATOR_MESSAGE[reason]} (stt.${reason})`,
    action: '',
  };
}

// 수업 녹음 정리(D-217). 과목·건수는 DB 값(recordings.course_name, 저장한 확인 필요 후보 수)만 쓴다.

const lectureHead = (course: string | null): string => `${subject(course)}수업 녹음`;

/** 정리가 끝났을 때. 확인할 일정이 있으면 그 건수, 없으면 요약을 보라는 말 */
export function lectureReadyReply(course: string | null, pending: number): string {
  const n = Number.isFinite(pending) ? Math.max(0, Math.floor(pending)) : 0;
  const tail = n > 0 ? `확인할 일정이 ${n}건 있어요.` : '요약을 봐 주세요.';
  return `${lectureHead(course)} 정리가 끝났어요. ${tail}`;
}

/** 정리 끝 푸시(proactive). 말풍선과 같은 글 */
export function lectureReadyPush(course: string | null, pending: number): PushText {
  return { title: 'Labre', body: lectureReadyReply(course, pending), action: '' };
}

/** 정리를 세 번 다시 해 봐도 안 됐을 때(받아쓴 글은 남아 있다) */
export function lectureFailedReply(course: string | null): string {
  return `${lectureHead(course)}은 받아쓴 글까지 저장했는데 정리하다 막혔어요. 몇 번 다시 해 봤는데 안 됐어요.`;
}

/** 오늘 정리 한도(학생 하루·워커 하루)에 걸려 다음 날로 미뤘을 때 */
export function lectureCapReply(course: string | null): string {
  return `${lectureHead(course)} 정리는 오늘 한도를 다 써서 내일 이어서 할게요.`;
}

/** 이번 주 합산 한도에 걸려 정리를 월요일로 미뤘을 때(D-594) */
export function lectureWeeklyCapReply(course: string | null): string {
  return `${lectureHead(course)} 정리는 이번 주 사용량을 다 써서 월요일에 이어서 할게요.`;
}

// 말로 한 공지 하루 전 알림(D-219). 등록 단계가 once 루틴의 제목·글로 쓴다. 과목은 DB 값(recordings.course_name),
// 무엇은 후보 종류(lecture_items.kind)의 고정 낱말, 날짜·시각은 등록한 user_items 값이다. 시각은 말했을 때만 싣는다.

const ORAL_WORD: Record<string, string> = {
  quiz: '퀴즈',
  exam: '시험',
  assignment: '과제',
  notice: '공지',
  change: '일정',
  other: '일정',
};
/** routines.title 상한(018) */
const TITLE_MAX = 30;

/** 루틴 제목 "{과목} {무엇} 하루 전"(2~30자). 과목은 마크다운 글자를 지우고 넘치면 자른다 */
export function lectureReminderTitle(course: string | null, kind: string): string {
  const tail = `${Object.hasOwn(ORAL_WORD, kind) ? ORAL_WORD[kind] : '일정'} 하루 전`;
  const name = course?.trim()
    ? alertCourse(course)
        .replace(/[\\`*_[\]()~#>!|<{}]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
    : '';
  const room = TITLE_MAX - [...tail].length - 1;
  const head = [...name].slice(0, Math.max(0, room)).join('').trim();
  return head ? `${head} ${tail}` : tail;
}

/** 알림 글: "내일 11/25(수)[ 14:00]이에요. 수업 중 말한 일정이에요." 하루 전 18:00에 울리므로 내일이다 */
export function lectureReminderText(ymd: string, hm: string | null): string {
  const day = formatDay(ymd, new Date(`${ymd}T00:00:00Z`), 'short');
  return `내일 ${day}${hm ? ` ${hm}` : ''}이에요. 수업 중 말한 일정이에요.`;
}

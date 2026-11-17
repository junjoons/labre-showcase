// S-10 정리 화면의 글을 만드는 순수 함수. 날짜·시각·과목 글은 DB 칸에서 템플릿으로 만든다(CLAUDE.md 규칙 6).
// 모델이 쓴 글은 quote(원문 인용)와 정리글·표시 요약뿐이고, 그 밖의 문장은 모두 여기 표에서 나온다.
import type { LectureItem, LectureItemKind, LectureMark } from '../../data/lecture';
import type { RecordingRow } from '../../data/recordings';
import type { UploadState } from './recordingModel';
import { seoulYmd } from '../../../../../packages/shared/src/date/seoul';
import { formatLength, formatTimer } from './recordingModel';
import { statusLine, type StatusLine } from './recordingStatus';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** YYYY-MM-DD → 'M/D(요일)'. 기기 시간대와 무관하게 UTC로 센다. */
export function mdLabel(ymd: string): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${WEEKDAYS[d.getUTCDay()]})`;
}

const dayBefore = (ymd: string): string => {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

/** '11:02에 들음'. 한 시간이 넘으면 h:mm:ss. */
export const heardLine = (ms: number): string => `${formatTimer(ms / 1000)}에 들음`;

/** 내가 표시한 순간 한 줄: '38:05 · 요약'. */
export function markLine(m: LectureMark): string {
  return `${formatTimer(m.atMs / 1000)} · ${m.summary.trim() || '표시한 순간'}`;
}

/** 정리 화면 맨 아래 데이터 안내(D-214 결정: 받아쓴 글은 내 계정에만, 서버 녹음은 받아쓴 뒤 지움). */
export const notesCaption = (): string =>
  '받아쓴 글은 내 계정에만 있어요. 서버의 녹음은 받아쓴 뒤 지웠고 폰 원본은 남아 있어요.';

// --- S-10 구역 ---

export type DoneSection =
  /** 올리는 중·확인 중·받아쓰는 중 n%·정리 중, 끝난 이유(short·empty·failed) 한 줄 */
  | { kind: 'status'; line: StatusLine }
  /** ready: 정리를 보인다 */
  | { kind: 'notes'; line: StatusLine };

export function doneSection(
  upload: UploadState | undefined,
  row: RecordingRow | null,
): DoneSection {
  const line = statusLine(upload, row);
  return row?.status === 'ready' ? { kind: 'notes', line } : { kind: 'status', line };
}

// --- 항목 카드 ---

/** 확인 필요 이유 표(검산 코드 → 쉬운 말). 위에 있는 코드가 먼저 말해진다. 표는 여기 한곳이다. */
const REASONS: [string, string][] = [
  ['single_path', '한 번만 들려서 맞는지 확인이 필요해요'],
  ['paths_disagree', '두 번 살펴봤는데 날짜가 서로 달라요'],
  ['date_not_in_quote', '들은 문장에 날짜가 그대로 나오지 않아요'],
  ['quote_uncertain', '받아쓴 글이 흐려서 문장이 조금 다를 수 있어요'],
  ['stt_uncertain', '받아쓰기가 불확실한 부분이에요'],
  ['weekday_mismatch', '말한 요일과 계산한 날짜의 요일이 달라요'],
  ['lms_conflict', 'LMS에 있는 날짜와 달라요'],
  ['past_date', '이미 지난 날짜로 들렸어요'],
  ['outside_semester', '학기 밖의 날짜로 들렸어요'],
  ['week_boundary', '이번 주인지 다음 주인지 확인이 필요해요'],
  ['today', '수업한 날과 같은 날이에요'],
  ['no_schedule', '날짜를 정하지 못했어요'],
  ['no_academic_calendar', '날짜를 정하지 못했어요'],
  ['out_of_range', '날짜를 정하지 못했어요'],
  ['invalid_date', '날짜를 정하지 못했어요'],
  ['unresolved', '날짜를 정하지 못했어요'],
  ['low_confidence', '확실하지 않게 들렸어요'],
];

/** 검산 코드 중 학생에게 말할 이유 한 줄. 시각 미정(time_unknown)처럼 안내용이거나 모르는 코드는 말하지 않는다. */
export function checkReason(checks: string[]): string | null {
  for (const [code, text] of REASONS) if (checks.includes(code)) return text;
  return null;
}

/** 알림을 못 건 이유(lecture_items.reminder_error → 쉬운 말). 모르는 코드는 이유 없이 사실만 말한다. */
const REMINDER_ERRORS: Record<string, string> = {
  past: '알림 시각이 이미 지났어요',
  routine_limit: '켜 둔 알림 루틴이 가득 찼어요',
};

const KIND_TAG: Record<LectureItemKind, string> = {
  change: '변경',
  quiz: '퀴즈',
  exam: '시험',
  assignment: '과제',
  notice: '공지',
  other: '공지',
};

export type ItemStage = 'decide' | 'working' | 'done' | 'ignored' | 'failed' | 'info';

export interface ItemView {
  id: string;
  tag: { label: string; tone: 'changed' | 'fill' };
  title: string;
  /** 'M/D(요일) · 시각 미정' | 'M/D(요일) HH:mm' | '날짜 확인 필요 · 시각 미정' */
  whenLine: string;
  heardLine: string;
  /** LMS와 다를 때만 '기존 3/20(금)' */
  previousLine: string | null;
  needsCheck: boolean;
  reason: string | null;
  quote: string;
  /** 후보 날짜가 둘 이상이고 아직 결정 전이면 고르기 칸. 아니면 null */
  choices: { ymd: string; label: string }[] | null;
  picked: string | null;
  /** 결정 전이고 날짜가 정해져 있어야 등록을 누를 수 있다 */
  canApprove: boolean;
  canUndo: boolean;
  stage: ItemStage;
  result: string | null;
}

/** 날짜가 있는 일정 후보인지. 날짜도 후보도 없는 안내는 '일정 아닌 공지'로 모은다. */
export const hasDate = (i: LectureItem): boolean =>
  i.resolvedDate !== null || i.dateCandidates.length > 0 || i.chosenDate !== null;

/** 보일 날짜: 고른 날짜, 후보가 하나면 그 날짜, 후보가 없으면 계산된 날짜. 둘 이상이면 고르기 전에는 null. */
function dateOf(i: LectureItem, picked: string | null): string | null {
  if (i.chosenDate) return i.chosenDate;
  if (i.dateCandidates.length >= 2) return picked;
  if (i.dateCandidates.length === 1) return i.dateCandidates[0]!;
  return i.resolvedDate;
}

function resultOf(i: LectureItem, date: string | null): string | null {
  const when = date ? mdLabel(date) : null;
  switch (i.status) {
    case 'pending':
      return null;
    case 'ignored':
      return '무시했어요 · 기존 일정은 그대로예요';
    case 'approved':
      return when ? `${when}로 등록하는 중이에요` : '등록하는 중이에요';
    case 'failed':
      return '등록하지 못했어요';
    case 'registered': {
      const head = when ? `${when}로 등록했어요` : '등록했어요';
      if (i.reminderError) {
        const why = REMINDER_ERRORS[i.reminderError];
        return `${head} · 알림은 걸지 못했어요${why ? `: ${why}` : ''}`;
      }
      if (i.reminderSeq !== null && date)
        return `${head} · ${mdLabel(dayBefore(date))} 18:00에 다시 알려 드릴게요`;
      return head;
    }
  }
}

export function itemView(i: LectureItem, picked?: string | null): ItemView {
  const pickedOk = picked && i.dateCandidates.includes(picked) ? picked : null;
  const date = dateOf(i, pickedOk);
  const undated = !hasDate(i);
  const pending = i.status === 'pending';
  const choosing = pending && i.dateCandidates.length >= 2;
  const time = i.resolvedTime ?? null;
  const when = date ? mdLabel(date) : '날짜 확인 필요';
  const stage: ItemStage = undated
    ? 'info'
    : ({
        pending: 'decide',
        approved: 'working',
        registered: 'done',
        ignored: 'ignored',
        failed: 'failed',
      }[i.status] as ItemStage);
  return {
    id: i.id,
    tag: { label: KIND_TAG[i.kind], tone: i.kind === 'change' ? 'changed' : 'fill' },
    title: i.title,
    whenLine: undated ? '날짜 없는 안내' : `${when}${time ? ` ${time}` : ' · 시각 미정'}`,
    heardLine: heardLine(i.startMs),
    previousLine: i.lmsPreviousYmd ? `기존 ${mdLabel(i.lmsPreviousYmd)}` : null,
    needsCheck: i.needsConfirmation || choosing,
    reason: checkReason(i.checks),
    quote: i.quote,
    choices: choosing ? i.dateCandidates.map((ymd) => ({ ymd, label: mdLabel(ymd) })) : null,
    picked: pickedOk,
    canApprove: !undated && pending && (!choosing || pickedOk !== null),
    canUndo: !undated && (i.status === 'ignored' || i.status === 'approved'),
    stage,
    result: undated ? null : resultOf(i, date),
  };
}

/** 일정 후보(확인 필요가 위, 그다음 들은 순서)와 날짜 없는 안내를 나눈다. */
export function splitItems(items: LectureItem[]): { dated: ItemView[]; undated: ItemView[] } {
  const sorted = [...items].sort((a, b) => a.startMs - b.startMs);
  const views = sorted.map((i) => ({ i, v: itemView(i) }));
  const dated = views.filter((x) => hasDate(x.i)).map((x) => x.v);
  const undated = views.filter((x) => !hasDate(x.i)).map((x) => x.v);
  // 정렬은 안정이라 들은 순서가 같은 급 안에서 남는다
  dated.sort((a, b) => Number(b.needsCheck) - Number(a.needsCheck));
  return { dated, undated };
}

// --- 대화방 카드 ---

export interface LectureCardView {
  /** '회로이론 수업 정리' */
  title: string;
  /** '3/4(수) · 1시간 15분' */
  sub: string;
  /** '확인할 일정 4건' | '확인할 일정을 모두 정했어요' | '확인할 일정이 없어요' */
  countLine: string;
}

/** 대화방 lecture: 카드의 글. 확인할 일정은 아직 정하지 않은 날짜 있는 후보다(날짜 없는 안내는 세지 않는다). */
export function lectureCardView(row: RecordingRow, items: LectureItem[]): LectureCardView {
  const dated = items.filter(hasDate);
  const pending = dated.filter((i) => i.status === 'pending').length;
  const ms = row.endedAt ? Date.parse(row.endedAt) - Date.parse(row.startedAt) : NaN;
  const day = mdLabel(seoulYmd(new Date(row.startedAt)));
  return {
    title: row.courseName ? `${row.courseName} 수업 정리` : '수업 정리',
    sub: Number.isFinite(ms) && ms > 0 ? `${day} · ${formatLength(ms)}` : day,
    countLine:
      pending > 0
        ? `확인할 일정 ${pending}건`
        : dated.length > 0
          ? '확인할 일정을 모두 정했어요'
          : '확인할 일정이 없어요',
  };
}

import { dDay, weekStart } from '../../../../../packages/shared/src/date/seoul';
import { syncTime } from '../../data/syncLabel';
import type { DeadlineItem, DeadlineSource, WeekReminder } from '../../data/types';
import { SETTINGS_HREF } from '../nav/routes';
import { isRemaining } from '../week/remaining';
import { kindWord, scheduleKind, type ScheduleKind } from '../week/scheduleKind';
import { ROW_TOKENS } from '../week/scheduleTokens';
import { ctaLabel } from './detailModel';

const KST = 9 * 3600_000;
const WEEK = ['일', '월', '화', '수', '목', '금', '토'] as const;

const REMINDER_TRIGGER_WORD = {
  once: '한 번',
  recurring: '반복',
  event: '마감 전',
} as const satisfies Record<WeekReminder['trigger'], string>;

const REMINDER_ID_RE = /^reminder:(\d{4}-\d{2}-\d{2}):(.+)$/;

const UNDATED_NOTICE = 'LMS에 마감일이 없어요. 수업 공지를 확인해 보세요';

/** 확정 일정 상세 화면 치수·글자·간격 상수(D-524). 종류 색·아이콘·상태 색은 scheduleTokens를 재사용한다. */
export const DETAIL_TOKENS = {
  padH: ROW_TOKENS.padH,
  topPad: 8,
  scrollPadBottom: 28,
  titleSize: 27,
  titleWeight: '700',
  titleLeading: 34,
  titleTrackingEm: -0.02,
  metaTop: 12,
  metaGap: 8,
  kindTagHeight: 28,
  kindTagPadLeft: 7,
  kindTagPadRight: 9,
  kindTagRadius: 8,
  kindTagGap: 4,
  kindTagFontSize: 14,
  kindTagFontWeight: '700',
  kindTagIconSize: 15,
  kindTagIconStroke: 2.2,
  courseSize: 15,
  courseLeading: 20,
  origTop: 12,
  origRadius: 12,
  origPadV: 10,
  origPadH: 12,
  origLabelSize: 14,
  origLabelWeight: '600',
  origLabelLeading: 18,
  origValueSize: 15,
  origValueLeading: 21,
  origValueTop: 2,
  fieldsTop: 22,
  fieldsRadius: 22,
  fieldsBorder: 1,
  fieldsPadH: 16,
  fieldPadV: 13,
  fieldGap: 12,
  fieldLabelWidth: 64,
  fieldLabelSize: 14,
  fieldLabelWeight: '600',
  fieldLabelLeading: 24,
  fieldValueSize: 17,
  fieldValueLeading: 24,
  fieldTagHeight: 24,
  fieldTagFontSize: 14,
  fieldTagFontWeight: '600',
  fieldTagPadH: 7,
  fieldTagRadius: 7,
  fieldSubSize: 15,
  fieldSubLeading: 21,
  fieldSubTop: 3,
  fieldSubStrongWeight: '600',
  quoteTop: 22,
  provenanceTop: 16,
  provenanceSize: 14,
  provenanceLeading: 20,
  provenanceIconSize: 15,
  provenanceGap: 6,
  bottomPadH: 20,
  bottomPadBottom: 30,
  bottomGradientHeight: 24,
  ctaHeight: 50,
  ctaRadius: 25,
  ctaFontSize: 17,
  ctaFontWeight: '600',
  ctaIconSize: 17,
  ctaIconGap: 6,
  reportHeight: 44,
  reportFontSize: 15,
  reportFontWeight: '500',
} as const;

export type DetailFieldTagTone = 'dd' | 'fill' | 'overdue';
export type DetailFieldSubTone = 'muted' | 'urgent' | 'accent';

export interface DetailFieldTag {
  text: string;
  tone: DetailFieldTagTone;
}

export interface DetailField {
  label: string;
  value: string;
  tag?: DetailFieldTag;
  sub?: string;
  subTone?: DetailFieldSubTone;
}

export interface DetailProvenance {
  icon: 'sparkles' | 'info';
  text: string;
}

export interface DetailCta {
  label: string;
  tone: 'primary' | 'secondary';
  external?: boolean;
  href?: string;
}

export interface DetailView {
  title: string;
  kindTag: { kind: ScheduleKind; word: string };
  course?: string;
  origTitle?: string;
  fields: DetailField[];
  provenance: DetailProvenance;
  cta?: DetailCta;
  canReport: boolean;
}

export type DetailEntry = DeadlineItem | WeekReminder;

export interface ReminderRouteKey {
  ymd: string;
  routineId: string;
}

export function isDetailReminder(entry: DetailEntry): entry is WeekReminder {
  return 'routineId' in entry && 'trigger' in entry;
}

/** 목록 카드가 보내는 'reminder:<YYYY-MM-DD>:<routineId>' id를 해석한다. */
export function parseReminderId(id: string | undefined): ReminderRouteKey | null {
  if (!id) return null;
  let candidate = id;
  let m = REMINDER_ID_RE.exec(candidate);
  if (!m) {
    try {
      candidate = decodeURIComponent(id);
    } catch {
      return null;
    }
    m = REMINDER_ID_RE.exec(candidate);
  }
  if (!m) return null;
  return { ymd: m[1]!, routineId: m[2]! };
}

/** 알림 날짜(YYYY-MM-DD)가 속한 주의 월요일(서울 기준). */
export function reminderWeekStart(ymd: string): string {
  return weekStart(new Date(`${ymd}T12:00:00+09:00`));
}

/** getWeekReminders 결과에서 경로 키와 일치하는 알림 회차를 찾는다. */
export function findReminderByRouteId(
  reminders: readonly WeekReminder[],
  key: ReminderRouteKey,
): WeekReminder | null {
  return reminders.find((r) => r.routineId === key.routineId && r.ymd === key.ymd) ?? null;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatMdWd(ymd: string): string {
  const s = new Date(`${ymd}T00:00:00Z`);
  return `${s.getUTCMonth() + 1}/${s.getUTCDate()}(${WEEK[s.getUTCDay()] ?? ''})`;
}

function formatSubmittedAt(iso: string | undefined): string {
  if (!iso) return '냈어요';
  const ms = Date.parse(iso.replace(/(\.\d{3})\d+/, '$1'));
  if (Number.isNaN(ms)) return '냈어요';
  const kst = new Date(ms + KST);
  const m = kst.getUTCMonth() + 1;
  const d = kst.getUTCDate();
  const wd = WEEK[kst.getUTCDay()] ?? '';
  const hh = pad2(kst.getUTCHours());
  const mm = pad2(kst.getUTCMinutes());
  return `${m}/${d}(${wd}) ${hh}:${mm}에 냈어요`;
}

function withReadTail(base: string, synced: string | null): string {
  return synced ? `${base} · ${synced}에 읽음` : base;
}

function noticeSourceText(source: DeadlineSource, synced: string | null): string {
  if (source === '직접') return '대화에서 등록했어요';
  if (source === '구두') return '수업 녹음에서 등록했어요';
  return withReadTail(`${source} 공지에서 읽었어요`, synced);
}

function buildReminderView(reminder: WeekReminder): DetailView {
  const datePart = reminder.time
    ? `${formatMdWd(reminder.ymd)} ${reminder.time}`
    : formatMdWd(reminder.ymd);
  return {
    title: reminder.title,
    kindTag: { kind: 'reminder', word: kindWord('reminder') },
    fields: [
      { label: '알려 줄 것', value: reminder.title },
      { label: '언제', value: `${datePart} · ${REMINDER_TRIGGER_WORD[reminder.trigger]}` },
      { label: '만든 곳', value: '대화에서 만든 알림' },
    ],
    provenance: {
      icon: 'info',
      text: '알림은 설정 › 알림·루틴에서 바꾸거나 끌 수 있어요',
    },
    cta: {
      label: '알림·루틴에서 바꾸기',
      tone: 'secondary',
      href: SETTINGS_HREF.routines,
    },
    canReport: false,
  };
}

/**
 * 확정 일정 상세 화면의 제목·딱지·필드·출처·하단 버튼 모델(D-524).
 * DeadlineItem과 WeekReminder를 모두 받으며, 시간 계산은 서울 기준 now 인자만 사용한다.
 */
export function detailView(item: DetailEntry, now: Date, lastSync?: string | null): DetailView {
  if (isDetailReminder(item)) return buildReminderView(item);

  const kind = scheduleKind(item);
  const rawTitle = item.title.trim();
  const summaryTitle = item.summaryTitle?.trim() || '';
  const title = summaryTitle || item.title;
  const origTitle = summaryTitle && summaryTitle !== rawTitle ? rawTitle : undefined;
  const course = item.course?.trim() || undefined;

  const fields: DetailField[] = [];
  const what = item.summaryWhat?.trim();
  if (what) fields.push({ label: '무엇을', value: what });

  const where = item.summaryWhere?.trim();
  if (where) fields.push({ label: '어디에', value: where });

  const whenLabel = kind === 'event' ? '언제' : '언제까지';
  const isDeadlineKind = kind === 'assignment' || kind === 'discussion';
  const isUndated = item.undated === true || !item.ymd;
  const isDone = item.submitted === true;

  const whenValue = isUndated
    ? UNDATED_NOTICE
    : item.timeUnknown || !item.time
      ? formatMdWd(item.ymd)
      : `${formatMdWd(item.ymd)} ${item.time}${item.endTime ? `–${item.endTime}` : ''}`;

  const whenField: DetailField = { label: whenLabel, value: whenValue };

  if (isDone) {
    whenField.sub = formatSubmittedAt(item.submittedAt);
    whenField.subTone = 'accent';
  } else if (isUndated) {
    if (isDeadlineKind) {
      whenField.sub = '아직 안 냈어요';
      whenField.subTone = 'muted';
    }
  } else {
    const days = dDay(item.ymd, now);
    const past =
      item.timeUnknown || !item.time
        ? days < 0
        : !isRemaining({ ymd: item.ymd, time: item.time }, now);

    if (past) {
      if (isDeadlineKind) {
        whenField.tag = { text: '마감 지남', tone: 'overdue' };
        whenField.sub = '아직 안 냈어요';
        whenField.subTone = 'urgent';
      }
    } else {
      whenField.tag = {
        text: days === 0 ? 'D-day' : `D-${days}`,
        tone: days <= 1 ? 'dd' : 'fill',
      };
      if (isDeadlineKind) {
        whenField.sub = '아직 안 냈어요';
        whenField.subTone = days <= 1 ? 'urgent' : 'muted';
      }
    }
  }

  fields.push(whenField);

  const scope = item.summaryScope?.trim();
  if (scope) fields.push({ label: '범위', value: scope });

  const bring = item.summaryBring?.trim();
  if (bring) fields.push({ label: '챙길 것', value: bring });

  const synced = syncTime(lastSync, now);
  const provenance: DetailProvenance =
    item.source === 'LMS'
      ? summaryTitle
        ? {
            icon: 'sparkles',
            text: withReadTail('LMS 과제 설명을 읽고 Labre가 제목을 정리했어요', synced),
          }
        : {
            icon: 'info',
            text: withReadTail('제목 정리 전이에요. LMS 원래 제목을 그대로 보여 드려요', synced),
          }
      : {
          icon: 'info',
          text: noticeSourceText(item.source, synced),
        };

  const url = item.originalUrl?.trim();
  const cta: DetailCta | undefined = url
    ? { label: ctaLabel(item), tone: 'primary', external: true }
    : undefined;

  return {
    title,
    kindTag: { kind, word: kindWord(kind) },
    ...(course ? { course } : {}),
    ...(origTitle ? { origTitle } : {}),
    fields,
    provenance,
    ...(cta ? { cta } : {}),
    canReport: !item.reported,
  };
}

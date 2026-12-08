// 녹음 목록 줄·검은 최근 녹음 카드·저장 카드에 쓰는 글과 숫자를 계산하는 순수 함수(D-557, 시안 B+).
// 기기 시간대 기준. React·RN을 모르고 기존 recordingView·recordingStatus를 건드리지 않는다.
import type { RecordingRow } from '../../data/recordings';
import { clockOf, formatLength, formatTimer, totalMs, type Manifest } from './recordingModel';
import { statusLine } from './recordingStatus';
import type { UploadProgress } from './upload';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;
const NO_COURSE_LABEL = '과목 없음';

/** 목록에 보일 최대 건수(맨 위 검은 카드 1 + 아래 흰 줄 3). */
export const LIST_LIMIT = 4;

export type ListStatusKind = 'progress' | 'done' | 'warn' | 'error';

export type ListRowStatus = {
  kind: ListStatusKind;
  text: string;
  percent: number | null;
  canRetry: boolean;
};

export type ListRow = {
  id: string;
  course: string | null;
  title: string;
  sub: string;
  markCount: number;
  status: ListRowStatus;
};

export type SavedCardStatus = ListRowStatus & {
  label: string;
};

export type SavedCard = {
  course: string | null;
  courseLabel: string;
  timeLine: string;
  big: string;
  status: SavedCardStatus;
};

function isValidIso(iso: string | null | undefined): iso is string {
  return typeof iso === 'string' && iso.length > 0 && Number.isFinite(Date.parse(iso));
}

function cleanCourse(name: string | null | undefined): string | null {
  if (typeof name !== 'string') return null;
  const trimmed = name.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function resolveCourse(m: Manifest | null, row: RecordingRow | null): string | null {
  // 올리기 상태가 있으면 정리 화면에서 고른 과목(null이면 '과목 없음')만 믿는다. 녹음 중 고른 과목으로 되돌아가지 않는다.
  if (m?.upload) return cleanCourse(m.upload.course);
  return cleanCourse(m?.course) ?? cleanCourse(row?.courseName);
}

function resolveLengthMs(m: Manifest | null, row: RecordingRow | null): number | null {
  if (m) return Array.isArray(m.takes) ? Math.max(0, totalMs(m)) : 0;
  if (row && isValidIso(row.startedAt) && isValidIso(row.endedAt)) {
    return Math.max(0, Date.parse(row.endedAt) - Date.parse(row.startedAt));
  }
  return null;
}

function resolveStatus(
  m: Manifest | null,
  row: RecordingRow | null,
  progress: UploadProgress | null,
): { status: ListRowStatus; isUploading: boolean } {
  const line = statusLine(m?.upload, row);
  const isUploading = (!row || row.status === 'uploading') && line.tone === 'progress';

  let percent: number | null = null;
  if (row?.status === 'transcribing') {
    percent = clampPercent(row.progress);
  } else if (isUploading && progress && progress.total > 0) {
    percent = clampPercent((progress.sent / progress.total) * 100);
  }

  return {
    status: {
      kind: line.tone,
      text: line.text,
      percent,
      canRetry: line.canRetry,
    },
    isUploading,
  };
}

/** '12/7 (월)' 형식의 날짜와 한 글자 요일(월·일 앞 0 없음, 기기 시간대). */
export function dayWithWeekday(iso: string): string {
  if (!isValidIso(iso)) return '';
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()} (${WEEKDAYS[d.getDay()]})`;
}

/** 목록 줄(흰 줄·검은 카드 공통)의 글과 상태·진행 퍼센트. */
export function listRowOf(
  m: Manifest | null,
  row: RecordingRow | null,
  progress: UploadProgress | null = null,
): ListRow {
  const course = resolveCourse(m, row);
  const courseLabel = course ?? NO_COURSE_LABEL;
  const startIso = m?.started_at ?? row?.startedAt ?? null;
  const day = isValidIso(startIso) ? dayWithWeekday(startIso) : '';
  const title = day ? `${courseLabel} · ${day}` : courseLabel;

  const lengthMs = resolveLengthMs(m, row);
  const subParts: string[] = [];
  if (isValidIso(startIso)) subParts.push(clockOf(startIso));
  if (lengthMs !== null) subParts.push(formatLength(lengthMs));
  const sub = subParts.join(' · ');

  const markCount = Array.isArray(m?.marks) ? m.marks.length : 0;
  const { status } = resolveStatus(m, row, progress);

  return {
    id: m?.id ?? row?.id ?? '',
    course,
    title,
    sub,
    markCount,
    status,
  };
}

/** 검은 최근 녹음 카드 아랫줄: 중요 표시가 있으면 ' · 중요 표시 N개'를 붙인다. */
export function heroSubOf(listRow: Pick<ListRow, 'sub' | 'markCount'>): string {
  if (listRow.markCount <= 0) return listRow.sub;
  const marks = `중요 표시 ${listRow.markCount}개`;
  return listRow.sub ? `${listRow.sub} · ${marks}` : marks;
}

/** 녹음 끝난 뒤 저장 카드에 쓰는 과목·시각 줄·큰 길이·상태. */
export function savedCardOf(
  m: Manifest | null,
  row: RecordingRow | null,
  progress: UploadProgress | null = null,
): SavedCard {
  const course = resolveCourse(m, row);
  const courseLabel = course ?? NO_COURSE_LABEL;
  const startIso = m?.started_at ?? row?.startedAt ?? null;
  const endCandidate = m ? (m.ended_at ?? m.health_at) : (row?.endedAt ?? null);
  const endIso = isValidIso(endCandidate) ? endCandidate : null;

  const markCount = Array.isArray(m?.marks) ? m.marks.length : 0;
  const timeHead = isValidIso(startIso)
    ? endIso
      ? `${dayWithWeekday(startIso)} ${clockOf(startIso)}–${clockOf(endIso)}`
      : `${dayWithWeekday(startIso)} ${clockOf(startIso)}`
    : '';
  const marksText = markCount > 0 ? `중요 표시 ${markCount}개` : '';
  const timeLine = timeHead && marksText ? `${timeHead} · ${marksText}` : timeHead || marksText;

  const lengthMs = resolveLengthMs(m, row) ?? 0;
  const big = formatTimer(lengthMs / 1000);

  const { status, isUploading } = resolveStatus(m, row, progress);
  const label =
    isUploading && status.percent !== null ? `올리는 중 ${status.percent}%` : status.text;

  return {
    course,
    courseLabel,
    timeLine,
    big,
    status: {
      ...status,
      label,
    },
  };
}

/** 최근순 목록(listStopped가 이미 정렬)에서 화면에 보일 앞 LIST_LIMIT개. */
export function visibleRows<T>(manifests: readonly T[]): T[] {
  return manifests.slice(0, LIST_LIMIT);
}

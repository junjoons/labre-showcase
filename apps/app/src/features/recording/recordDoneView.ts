// 수업 정리 화면(S-10, RecordDoneScreen) 표시 모델(D-239). 순수 함수만: 데이터 조회·상태 기계는 그대로 두고
// 위 유리 띠의 상태 칩, 머리의 메타 한 줄과 진행 막대, 본문 구역 순서, 본문 끝 버튼만 정한다.
import type { LectureItem, LectureNotes } from '../../data/lecture';
import type { RecordingRow } from '../../data/recordings';
import { hasDate, mdLabel, type ItemView } from './lectureModel';
import { clockOf, formatLength } from './recordingModel';
import type { StatusLine } from './recordingStatus';

export type DoneChip = { label: string; tone: StatusLine['tone'] };

/** 위 띠의 짧은 상태 칩. 긴 사정(한도·실패 이유)은 본문 알림 줄이 말한다. */
export function doneChip(line: StatusLine, row: RecordingRow | null): DoneChip {
  switch (line.tone) {
    case 'progress':
      return { label: line.text, tone: 'progress' };
    case 'done':
      return { label: '정리 끝', tone: 'done' };
    case 'error':
      return { label: '실패', tone: 'error' };
    case 'warn':
      return {
        label: row?.status === 'short' || row?.status === 'empty' ? '받아쓰지 않음' : '기다리는 중',
        tone: 'warn',
      };
  }
}

/** 진행 막대 비율(0~1). 받아쓰는 중이면 서버 진행률, 올리는 중이면 올린 조각 비율. 그 밖은 막대 없음. */
export function doneProgress(
  row: RecordingRow | null,
  sent: { sent: number; total: number } | null,
): number | null {
  if (row?.status === 'transcribing') return Math.max(0, Math.min(100, row.progress)) / 100;
  if ((!row || row.status === 'uploading') && sent && sent.total > 0)
    return Math.max(0, Math.min(1, sent.sent / sent.total));
  return null;
}

const localYmd = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** 머리의 한 줄: '3/4(수) · 10:30–11:45 · 1시간 15분'. 시각은 clockOf와 같은 기기 시각. 모르는 칸은 뺀다. */
export function doneMeta(
  startIso: string | null,
  endIso: string | null,
  lengthMs: number | null,
): string {
  return [
    startIso ? mdLabel(localYmd(startIso)) : null,
    startIso ? (endIso ? `${clockOf(startIso)}–${clockOf(endIso)}` : clockOf(startIso)) : null,
    lengthMs !== null && lengthMs > 0 ? formatLength(lengthMs) : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

export type DoneSectionKey = 'summary' | 'schedule' | 'marks' | 'undated' | 'detail';
export type DoneBlock = { key: DoneSectionKey; title: string; empty?: string };

/**
 * 정리 본문 구역: 요약 → 확인할 일정 → 중요 표시한 지점 → 그 밖(일정 아닌 공지, 상세 노트).
 * 확인할 일정은 후보를 읽었으면 비어도 한 줄 안내로 남기고, 다른 빈 구역은 제목째 숨긴다.
 */
export function doneSections(
  notes: LectureNotes | null,
  split: { dated: ItemView[]; undated: ItemView[] } | null,
): DoneBlock[] {
  const out: DoneBlock[] = [];
  if (notes && notes.quickReview.length > 0) out.push({ key: 'summary', title: '요약' });
  if (split)
    out.push(
      split.dated.length > 0
        ? { key: 'schedule', title: '확인할 일정' }
        : { key: 'schedule', title: '확인할 일정', empty: '확인할 일정이 없어요' },
    );
  if (notes && notes.marks.length > 0) out.push({ key: 'marks', title: '중요 표시한 지점' });
  if (split && split.undated.length > 0) out.push({ key: 'undated', title: '일정 아닌 공지' });
  if (notes && notes.detailedNotes.trim()) out.push({ key: 'detail', title: '상세 노트' });
  return out;
}

export type DoneAction = {
  key: 'retry' | 'chat';
  title: string;
  variant: 'primary' | 'secondary';
};

/**
 * 본문 맨 끝의 일반 버튼(D-247: 떠 있는 유리 층은 화면당 하나라 위 띠만 남겼다). 지금 있는 행동만:
 * 다시 올리기(될 때만, 주 버튼)와 대화로 돌아가기(혼자면 주 버튼, 다시 올리기와 함께면 보조).
 */
export function doneActions(line: StatusLine): DoneAction[] {
  const chat = { key: 'chat', title: '대화로 돌아가기' } as const;
  return line.canRetry
    ? [
        { key: 'retry', title: '다시 올리기', variant: 'primary' },
        { ...chat, variant: 'secondary' },
      ]
    : [{ ...chat, variant: 'primary' }];
}

/** 대화 수업 정리 카드의 건수 줄 표시: 정할 일정이 남았으면 check, 다 정했으면 done, 일정이 없으면 none. */
export function lectureCardTone(items: LectureItem[]): 'check' | 'done' | 'none' {
  const dated = items.filter(hasDate);
  if (dated.some((i) => i.status === 'pending')) return 'check';
  return dated.length > 0 ? 'done' : 'none';
}

/** 저장 카드 진행 줄에서 끝 퍼센트('18%'·'42%')만 떼어 흰색 600으로 강조할 수 있게 나눈다. */
export function splitStatusPercent(
  label: string,
  percent: number | null,
): { head: string; pct: string | null } {
  if (percent === null) return { head: label, pct: null };
  const pct = `${percent}%`;
  if (!label.endsWith(pct)) return { head: label, pct: null };
  return { head: label.slice(0, label.length - pct.length), pct };
}

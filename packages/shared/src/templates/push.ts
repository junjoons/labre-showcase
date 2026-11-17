import { formatDay, seoulYmd } from '../date/seoul';
import { escapeMarkdown, oneLine } from './answers';
import { chipLine } from './chips';
import { courseLabel } from './lms';

export type PushText = { title: string; body: string; action: string };
// 푸시: 1행 제목, 2행 요일·시각·대상, 3행 링크 라벨. 학번·이름·자료 내용은 받지 않는다.
export const pushLines = (p: PushText): string =>
  [p.title, p.body, p.action].filter(Boolean).join('\n');

const day = (due: Date, now: Date) => formatDay(seoulYmd(due), now, 'short');
const md = (d: Date) => seoulYmd(d).replace(/^\d+-0?(\d+)-0?(\d+)$/, '$1/$2');
const hhmm = (d: Date) => {
  const s = new Date(d.getTime() + 9 * 3600_000);
  return `${String(s.getUTCHours()).padStart(2, '0')}:${String(s.getUTCMinutes()).padStart(2, '0')}`;
};

/**
 * 하루 전 알림 항목의 종류(D-223). 과제는 제출, 토론은 참여, 영상은 출결에 반영되는 시청이다. other는 종류를 모르는 마감
 * (학생이 직접 만든 것 등)이고 할 일 거르기(D-223) 뒤의 LMS 행에는 없다
 */
export type DueKind = 'assignment' | 'discussion' | 'video' | 'other';
const DUE_KINDS: DueKind[] = ['assignment', 'discussion', 'video', 'other'];
const KIND_WORD: Record<DueKind, string> = {
  assignment: '과제',
  discussion: '토론',
  video: '영상',
  other: '그 밖',
};
/** 한 건 푸시 본문의 시각 뒤 꼬리 */
const PUSH_ACT: Record<DueKind, string> = {
  assignment: ' 제출',
  discussion: ' 참여',
  video: ' 시청 · 출결 반영',
  other: '',
};
/** 말풍선 항목 줄의 시각 뒤 꼬리 */
const CHAT_ACT: Record<DueKind, string> = {
  assignment: ' 제출',
  discussion: ' 참여',
  video: ' 시청(출결 반영)',
  other: '',
};

/** N-01 마감 D-1 한 건. 마감 시각은 실제 due의 서울 시각, 꼬리는 종류에 맞춘다(D-223) */
export function d1Push(i: {
  course: string;
  item: string;
  due: Date;
  now: Date;
  kind: DueKind;
}): PushText {
  const wd = day(i.due, i.now).match(/\((.)\)/)![1];
  return {
    title: `[D-1] ${courseLabel(i.course)} ${i.item}`,
    body: `내일(${wd}) ${hhmm(i.due)}까지${PUSH_ACT[i.kind]}`,
    action: 'LMS에서 보기 ›',
  };
}

/** 종류별 개수 "과제 2 · 영상 1"(과제·토론·영상·그 밖 순, 0건 종류는 뺀다) */
const kindCounts = (kinds: DueKind[]) =>
  DUE_KINDS.map((k) => [k, kinds.filter((x) => x === k).length] as const)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${KIND_WORD[k]} ${n}`)
    .join(' · ');

/** N-01 마감 D-1 여러 건. 제목에 건수와 종류별 개수(D-223), 본문은 과목·제목 나열 */
export function d1ManyPush(i: {
  items: { course: string; item: string; kind: DueKind }[];
}): PushText {
  return {
    title: `[D-1] 내일 마감 ${i.items.length}건 · ${kindCounts(i.items.map((x) => x.kind))}`,
    body: i.items.map((x) => `${courseLabel(x.course)} ${x.item}`).join(' · '),
    action: 'LMS에서 보기 ›',
  };
}

/**
 * 하루 전 알림 대화 말풍선(D-223). 첫 줄 "내일 마감이 N건 있어요." 뒤에 종류 칩 줄(chips.ts chipLine, answers.ts by_type 마감 카드와
 * 같은 문법이라 앱이 칩으로 그린다)과 그 아래 항목 줄 "- 과목 제목 · HH:MM까지 제출". 영상은 "영상 N분 · HH:MM까지 시청(출결 반영)".
 * 앱은 Labre 말풍선을 마크다운으로 그리므로 LMS 글(과목·제목)은 한 줄로 만들고 이스케이프한다. 항목은 종류 안에서 마감 순이다
 */
export function d1ChatText(
  items: { course: string; title: string; due: Date; kind: DueKind; minutes?: number | null }[],
): string {
  const blocks = [`내일 마감이 ${items.length}건 있어요.`];
  for (const kind of DUE_KINDS) {
    const rows = items
      .filter((x) => x.kind === kind)
      .sort((a, b) => a.due.getTime() - b.due.getTime());
    if (rows.length === 0) continue;
    const lines = rows.map((x) => {
      const name = escapeMarkdown(oneLine(`${courseLabel(x.course)} ${x.title}`));
      const length = kind === 'video' && x.minutes && x.minutes > 0 ? ` · 영상 ${x.minutes}분` : '';
      return `- ${name}${length} · ${hhmm(x.due)}까지${CHAT_ACT[kind]}`;
    });
    blocks.push([chipLine(kind, { count: rows.length }), ...lines].join('\n'));
  }
  return blocks.join('\n\n');
}

/** N-02 주간 브리핑 */
export function weeklyPush(i: { items: { label: string; due: Date }[] }): PushText {
  return {
    title: `이번 주 마감 ${i.items.length}건 (월요일 브리핑)`,
    body: i.items.map((x) => `${x.label} ${md(x.due)}`).join(' · '),
    action: '',
  };
}

/** N-03 기한 변경 */
export function changedPush(i: {
  course: string;
  item: string;
  newDue: Date;
  oldDue: Date;
  source: string;
  noticedAt: Date;
  now: Date;
}): PushText {
  return {
    title: `[변경] ${courseLabel(i.course)} ${i.item} → ${day(i.newDue, i.now)}`,
    body: `${i.source} (${md(i.noticedAt)}) · 기존 ${day(i.oldDue, i.now)}`,
    action: '원문 보기 ›',
  };
}

/** N-04 대상 불확실 */
export function uncertainPush(i: {
  title: string;
  reason: string;
  due: Date;
  now: Date;
}): PushText {
  return {
    title: `[확인 필요] ${i.title}`,
    body: `${i.reason} · ${day(i.due, i.now)} ${hhmm(i.due)}까지`,
    action: '해당 안 됨 신고 ›',
  };
}

/** N-08 필수 신청(학생회) */
export function requiredPush(i: {
  title: string;
  due: Date;
  audience: string;
  now: Date;
}): PushText {
  return {
    title: `[D-1] ${i.title}`,
    body: `${day(i.due, i.now)} ${hhmm(i.due)}까지 · ${i.audience}`,
    action: '신청 링크 ›',
  };
}

/**
 * 예약 동기화가 학교 로그인 잠금(틀린 비밀번호, 로그인 뒤 LMS 미도달)으로 멈췄다(D-30). 받는 값이 없어
 * 날짜·과목·주소·화면 문구·비밀 값이 들어갈 자리가 없다. 앱 대화 카드와 푸시가 같은 문장을 쓴다
 */
export function reloginLockedPush(): PushText {
  return {
    title: '[자동 동기화 멈춤] 학교 로그인',
    body: '금고 비밀번호를 고칠 때까지 자동으로 다시 로그인하지 않아요.',
    action: '금고 열기 ›',
  };
}

/** 시험 푸시(live:push). 날짜·시각은 호출자가 준 시계 값이다 */
export function testPush(i: { now: Date }): PushText {
  return { title: '[시험] Labre 알림', body: `${md(i.now)} ${hhmm(i.now)} 발송 확인`, action: '' };
}

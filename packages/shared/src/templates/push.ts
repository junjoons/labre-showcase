import { formatDay, seoulYmd } from '../date/seoul';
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

/** N-01 마감 D-1 (23:59 마감 고정) */
export function d1Push(i: { course: string; item: string; due: Date; now: Date }): PushText {
  const wd = day(i.due, i.now).match(/\((.)\)/)![1];
  return {
    title: `[D-1] ${courseLabel(i.course)} ${i.item}`,
    body: `내일(${wd}) 23:59까지 시청 · 출결 반영`,
    action: 'LMS에서 보기 ›',
  };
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

// 먼저 알리기(D-158, 주인 결정 9): 새 성적·내 제출물의 새 코멘트·내 과목 새 공지. 모델이 말하지 않았을 때의 대화방 한 줄과 푸시 글.
// 대화방 줄은 사람 비서처럼 한 마디(해요체, 끝 부호). 푸시 글은 종류와 과목만 싣고 점수·코멘트 글·공지 본문은 잠금 화면에 싣지 않는다.
import { escapeMarkdown } from './answers';
import { courseLabel } from './lms';
import type { PushText } from './push';

/** 알림 종류. grade 새 성적, comment 내 제출물의 새 코멘트, notice 내 과목 새 공지 */
export type AlertKind = 'grade' | 'comment' | 'notice';
export const ALERT_KINDS: readonly AlertKind[] = ['grade', 'comment', 'notice'];

/** 한 회차 말풍선에 싣는 새것 상한(D-196부터 글머리 수). 넘치면 alertMoreLine */
export const ALERT_BUBBLES_MAX = 3;

/** 대화방 한 줄의 재료. course·title은 정화한 LMS 글이다 */
export interface AlertLineItem {
  kind: AlertKind;
  course: string;
  title: string;
  score?: number | null;
  possible?: number | null;
}

/** 보이는 과목명: 코드 접두(courseLabel)와 학기 접두(2026-2 )를 뗀다. 떼고 나서 비면 courseLabel */
export function alertCourse(name: string): string {
  const label = courseLabel(name);
  return label.replace(/^[0-9]{4}-[0-9]\s*/, '').trim() || label;
}

/** 점수 숫자: 정수는 그대로, 소수는 둘째 자리까지 */
const num = (n: number) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));

/** 모델이 말하지 않았을 때 새것 하나의 한 줄. LMS 과목·제목은 escapeMarkdown(D-196: 말풍선이 마크다운을 그려도 링크·강조·칩이 되지 않게) */
export function alertLine(i: AlertLineItem): string {
  const course = escapeMarkdown(alertCourse(i.course));
  const title = escapeMarkdown(i.title);
  if (i.kind === 'grade') {
    const head = `${course} ${title} 점수가 나왔어요.`;
    if (typeof i.score !== 'number') return head;
    return typeof i.possible === 'number' && i.possible > 0
      ? `${head} ${num(i.possible)}점 만점에 ${num(i.score)}점이에요.`
      : `${head} ${num(i.score)}점이에요.`;
  }
  if (i.kind === 'comment') return `${course} ${title}에 새 코멘트가 달렸어요.`;
  return `${course}에 '${title}' 공지가 새로 올라왔어요.`;
}

/** 말풍선 상한을 넘은 나머지 */
export function alertMoreLine(n: number): string {
  return `그 밖에 ${n}개 더 올라왔어요.`;
}

/** 새것이 둘 이상일 때 한 말풍선의 첫 문장(D-196) */
export const ALERT_LIST_HEAD = 'LMS에 새 소식이 올라왔어요.';

/**
 * 모델이 말하지 않았을 때의 말풍선. 하나면 그 한 줄, 둘 이상이면 한 말풍선에 첫 문장 + 앞 ALERT_BUBBLES_MAX개 글머리 목록,
 * 넘치면 끝에 나머지 수 한 줄(D-196)
 */
export function alertLines(items: readonly AlertLineItem[]): string[] {
  if (items.length === 0) return [];
  if (items.length === 1) return [alertLine(items[0]!)];
  const more = items.length - ALERT_BUBBLES_MAX;
  return [
    [
      ALERT_LIST_HEAD,
      ...items.slice(0, ALERT_BUBBLES_MAX).map((i) => `- ${alertLine(i)}`),
      ...(more > 0 ? [alertMoreLine(more)] : []),
    ].join('\n'),
  ];
}

const PUSH_WHAT: Record<AlertKind, string> = {
  grade: '새 성적이 올라왔어요.',
  comment: '새 코멘트가 달렸어요.',
  notice: '새 공지가 올라왔어요.',
};

/**
 * 먼저 알리기 푸시 하나(D-158 5). 첫 새것의 종류와 과목만, 나머지는 있다는 말만(숫자 없음). 점수·제목·코멘트 글·공지 본문을 받지 않는다(받는 칸이 없다)
 */
export function alertPush(first: { kind: AlertKind; course: string }, total: number): PushText {
  const head = `${alertCourse(first.course)} ${PUSH_WHAT[first.kind]}`;
  return {
    title: 'Labre',
    body: total > 1 ? `${head} 다른 소식도 있어요.` : head,
    action: '',
  };
}

const KIND_WORD: Record<AlertKind, string> = { grade: '성적', comment: '코멘트', notice: '공지' };

/** alerts_update 결과의 쉬운 이름(모델이 확인 한 줄에 쓴다) */
export function alertKindWord(kind: AlertKind): string {
  return KIND_WORD[kind];
}

/**
 * 깨움 푸시(D-165). 과목과 찾았는지만(점수·LMS 본문 없음). 과목을 모르면 과목 없이. 분류는 proactive(밤 차단은 notify-policy 한 곳)
 */
export function wakePush(course: string | null, found: boolean): PushText {
  const what = found ? '찾던 내용이 나왔어요.' : '아직 못 찾았어요.';
  const head = course ? alertCourse(course) : '';
  return { title: 'Labre', body: head ? `${head} ${what}` : what, action: '' };
}

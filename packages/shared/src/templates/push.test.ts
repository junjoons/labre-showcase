import { describe, expect, it } from 'vitest';
import {
  changedPush,
  d1Push,
  pushLines,
  reloginLockedPush,
  requiredPush,
  testPush,
  uncertainPush,
  weeklyPush,
} from './push';
import { alertPush, wakePush } from './alerts';

const now = new Date('2026-03-04T09:00:00Z'); // 서울 3/4 18:00
const at = (s: string) => new Date(`${s}+09:00`);

describe('push templates', () => {
  it('N-01 3행 형식이 예시와 같다', () => {
    const t = d1Push({
      course: '회로이론',
      item: '1주차 강의 영상',
      due: at('2026-03-05T23:59:00'),
      now,
    });
    expect(pushLines(t)).toBe(
      '[D-1] 회로이론 1주차 강의 영상\n내일(목) 23:59까지 시청 · 출결 반영\nLMS에서 보기 ›',
    );
  });
  it('D-1·변경 제목은 과목 코드 접두를 뗀다(D-45)', () => {
    const due = at('2026-03-05T23:59:00');
    const course = '202600XX00000_회로이론';
    expect(d1Push({ course, item: '영상', due, now }).title).toBe('[D-1] 회로이론 영상');
    const changed = changedPush({
      course,
      item: '퀴즈',
      newDue: due,
      oldDue: due,
      source: '공지',
      noticedAt: due,
      now,
    });
    expect(changed.title).not.toContain('202620');
  });
  it('N-02', () => {
    const t = weeklyPush({
      items: [
        { label: '회로이론 1주차 영상', due: at('2026-03-05T23:59:00') },
        { label: '전자기학 과제', due: at('2026-03-06T23:59:00') },
        { label: '수강정정', due: at('2026-03-06T23:59:00') },
      ],
    });
    expect(t.title).toBe('이번 주 마감 3건 (월요일 브리핑)');
    expect(t.body).toBe('회로이론 1주차 영상 3/5 · 전자기학 과제 3/6 · 수강정정 3/6');
  });
  it('N-03', () => {
    const t = changedPush({
      course: '회로이론',
      item: '퀴즈',
      newDue: at('2026-03-25T12:00:00'),
      oldDue: at('2026-03-20T12:00:00'),
      source: '교수님 수업 중 공지',
      noticedAt: at('2026-03-04T10:00:00'),
      now,
    });
    expect(pushLines(t)).toBe(
      '[변경] 회로이론 퀴즈 → 3/25(수)\n교수님 수업 중 공지 (3/4) · 기존 3/20(금)\n원문 보기 ›',
    );
  });
  it('N-04', () => {
    const t = uncertainPush({
      title: '교내장학 신청',
      reason: '대상이 3학년 이상일 수 있음',
      due: at('2026-03-09T17:00:00'),
      now,
    });
    expect(pushLines(t)).toBe(
      '[확인 필요] 교내장학 신청\n대상이 3학년 이상일 수 있음 · 3/9(월) 17:00까지\n해당 안 됨 신고 ›',
    );
  });
  it('N-08', () => {
    const t = requiredPush({
      title: '학생회 MT 참가 신청',
      due: at('2026-03-05T23:59:00'),
      audience: '융합전자 1학년',
      now,
    });
    expect(pushLines(t)).toBe(
      '[D-1] 학생회 MT 참가 신청\n3/5(목) 23:59까지 · 융합전자 1학년\n신청 링크 ›',
    );
  });
  it('예약 동기화 재로그인 멈춤(D-30)은 받는 값이 없는 고정 문장이다', () => {
    expect(pushLines(reloginLockedPush())).toBe(
      '[자동 동기화 멈춤] 학교 로그인\n금고 비밀번호를 고칠 때까지 자동으로 다시 로그인하지 않아요.\n금고 열기 ›',
    );
    expect(reloginLockedPush.length).toBe(0);
  });
  it('시험 푸시는 시계 값만 담는다', () => {
    expect(pushLines(testPush({ now }))).toBe('[시험] Labre 알림\n3/4 18:00 발송 확인');
  });
});

// D-196 (라): 대화 카드가 칩 줄·글머리·링크로 바뀌어도 푸시 글은 따로 만든 고정 문구라 잠금 화면에 마크다운 꼴이 나오지 않는다
describe('푸시 글에는 칩 줄·글머리·링크·강조 꼴이 없다(D-196)', () => {
  /** 마크다운 글자가 든 제목·과목(꼴을 만들 만한 글자: # [ ] ( ) * _ ` -) */
  const TITLE = '#3 [Ch4] 보고서_최종 (A*) `코드` - 초안';
  const COURSE = '202600XX00001_[가상] 회로이론 #2';
  const FORMS = ['### ', '- [', '](', '**'];
  const texts = [
    d1Push({ course: COURSE, item: TITLE, due: at('2026-03-05T23:59'), now }),
    weeklyPush({ items: [{ label: TITLE, due: at('2026-03-06T23:59') }] }),
    changedPush({
      course: COURSE,
      item: TITLE,
      newDue: at('2026-03-07T23:59'),
      oldDue: at('2026-03-06T23:59'),
      source: TITLE,
      noticedAt: now,
      now,
    }),
    uncertainPush({ title: TITLE, reason: TITLE, due: at('2026-03-06T23:59'), now }),
    requiredPush({ title: TITLE, due: at('2026-03-06T23:59'), audience: COURSE, now }),
    reloginLockedPush(),
    testPush({ now }),
    alertPush({ kind: 'notice', course: COURSE }, 2),
    alertPush({ kind: 'grade', course: COURSE }, 1),
    wakePush(COURSE, true),
  ];

  it.each(texts.map((t, i) => [i, t] as const))('%i번 푸시', (_i, t) => {
    const all = pushLines(t);
    for (const form of FORMS) expect(all).not.toContain(form);
    expect(all.split('\n').some((l) => l.startsWith('- ') || l.startsWith('### '))).toBe(false);
    // 꼴을 만드는 이스케이프(\[ 등)를 붙이지 않는다: 잠금 화면에 기호가 그대로 보인다
    expect(all).not.toContain('\\');
  });
});

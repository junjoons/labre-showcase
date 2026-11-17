import { describe, expect, it } from 'vitest';
import {
  changedPush,
  d1ChatText,
  d1ManyPush,
  d1Push,
  pushLines,
  reloginLockedPush,
  requiredPush,
  testPush,
  uncertainPush,
  weeklyPush,
} from './push';
import { alertPush, wakePush } from './alerts';
import { parseChipLine } from './chips';

const now = new Date('2026-03-04T09:00:00Z'); // 서울 3/4 18:00
const at = (s: string) => new Date(`${s}+09:00`);

describe('push templates', () => {
  it('N-01 3행 형식이 예시와 같다', () => {
    const t = d1Push({
      course: '회로이론',
      item: '1주차 강의 영상',
      due: at('2026-03-05T23:59:00'),
      now,
      kind: 'video',
    });
    expect(pushLines(t)).toBe(
      '[D-1] 회로이론 1주차 강의 영상\n내일(목) 23:59까지 시청 · 출결 반영\nLMS에서 보기 ›',
    );
  });
  it('D-1·변경 제목은 과목 코드 접두를 뗀다(D-45)', () => {
    const due = at('2026-03-05T23:59:00');
    const course = '202600XX00000_회로이론';
    expect(d1Push({ course, item: '영상', due, now, kind: 'video' }).title).toBe(
      '[D-1] 회로이론 영상',
    );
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
    d1Push({ course: COURSE, item: TITLE, due: at('2026-03-05T23:59'), now, kind: 'assignment' }),
    d1ManyPush({
      items: [
        { course: COURSE, item: TITLE, kind: 'assignment' },
        { course: COURSE, item: TITLE, kind: 'video' },
      ],
    }),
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

// D-223: 하루 전 알림을 종류(과제 제출·토론 참여·출결 영상 시청)별로 나눠 보이고, 마감 시각은 실제 due_at이다
describe('하루 전 알림 종류별 문구 (D-223)', () => {
  const due = at('2026-03-05T18:00:00');
  it('한 건 푸시 본문이 종류에 맞다: 과제 제출·토론 참여·영상 시청 · 출결 반영, 시각은 실제 마감', () => {
    const one = (kind: 'assignment' | 'discussion' | 'video') =>
      d1Push({ course: '회로이론', item: '항목', due, now, kind }).body;
    expect(one('assignment')).toBe('내일(목) 18:00까지 제출');
    expect(one('discussion')).toBe('내일(목) 18:00까지 참여');
    expect(one('video')).toBe('내일(목) 18:00까지 시청 · 출결 반영');
    expect(one('assignment')).not.toContain('시청');
  });

  it('여러 건 푸시 제목에 종류별 개수가 보인다', () => {
    const t = d1ManyPush({
      items: [
        { course: '202600XX00000_회로이론', item: 'HW5', kind: 'assignment' },
        { course: '전자기학', item: '보고서', kind: 'assignment' },
        { course: '회로이론', item: '10주차 강의', kind: 'video' },
      ],
    });
    expect(t.title).toBe('[D-1] 내일 마감 3건 · 과제 2 · 영상 1');
    expect(t.body).toBe('회로이론 HW5 · 전자기학 보고서 · 회로이론 10주차 강의');
  });

  it('말풍선: 첫 줄 건수 문장, 종류 칩 줄과 그 아래 항목 줄, 기호 머리말·출결 대상 아님 꼬리가 없다', () => {
    const text = d1ChatText([
      { course: '202600XX00000_회로이론', title: 'HW5', due, kind: 'assignment' },
      { course: '전자기학', title: '토론 3', due: at('2026-03-05T23:59:00'), kind: 'discussion' },
      {
        course: '회로이론',
        title: '10주차 강의',
        due: at('2026-03-05T23:59:00'),
        kind: 'video',
        minutes: 32,
      },
      { course: '회로이론', title: 'HW6', due: at('2026-03-05T09:00:00'), kind: 'assignment' },
    ]);
    expect(text).toBe(
      [
        '내일 마감이 4건 있어요.',
        '',
        '### 📝 과제 · 2개',
        '- 회로이론 HW6 · 09:00까지 제출',
        '- 회로이론 HW5 · 18:00까지 제출',
        '',
        '### 💬 토론 · 1개',
        '- 전자기학 토론 3 · 23:59까지 참여',
        '',
        '### 🎬 출결 영상 · 1개',
        '- 회로이론 10주차 강의 · 영상 32분 · 23:59까지 시청(출결 반영)',
      ].join('\n'),
    );
    expect(text).not.toContain('[D-1]');
    expect(text).not.toContain('출결 대상 아님');
    // 앱이 칩으로 그리는 줄(answers.ts by_type 마감 카드와 같은 chipLine 문법)
    const chips = text
      .split('\n')
      .filter((l) => l.startsWith('### '))
      .map(parseChipLine);
    expect(chips.map((c) => c?.key)).toEqual(['assignment', 'discussion', 'video']);
  });

  it('한 종류뿐이면 칩 줄 하나, 길이 모르는 영상은 길이를 빼고, 제목의 마크다운 글자는 이스케이프한다', () => {
    const text = d1ChatText([
      { course: '회로이론', title: '[Ch4] 강의_1', due, kind: 'video', minutes: null },
    ]);
    expect(text).toBe(
      [
        '내일 마감이 1건 있어요.',
        '',
        '### 🎬 출결 영상 · 1개',
        '- 회로이론 \\[Ch4\\] 강의\\_1 · 18:00까지 시청(출결 반영)',
      ].join('\n'),
    );
  });
});

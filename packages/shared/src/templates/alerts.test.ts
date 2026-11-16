import { describe, expect, it } from 'vitest';
import {
  ALERT_LIST_HEAD,
  alertLine,
  alertLines,
  alertMoreLine,
  alertPush,
  wakePush,
} from './alerts';

describe('먼저 알리기 템플릿(D-158)', () => {
  it('종류별 한 줄은 해요체이고 끝 부호가 있다', () => {
    expect(
      alertLine({ kind: 'grade', course: '회로이론', title: '과제2', score: 27, possible: 30 }),
    ).toBe('회로이론 과제2 점수가 나왔어요. 30점 만점에 27점이에요.');
    expect(alertLine({ kind: 'grade', course: '회로이론', title: '과제2', score: 18.5 })).toBe(
      '회로이론 과제2 점수가 나왔어요. 18.5점이에요.',
    );
    expect(alertLine({ kind: 'grade', course: '회로이론', title: '과제2' })).toBe(
      '회로이론 과제2 점수가 나왔어요.',
    );
    expect(alertLine({ kind: 'comment', course: '202600XX00000_회로이론', title: '보고서1' })).toBe(
      '회로이론 보고서1에 새 코멘트가 달렸어요.',
    );
    expect(alertLine({ kind: 'comment', course: '2026-2 회로이론', title: '보고서1' })).toBe(
      '회로이론 보고서1에 새 코멘트가 달렸어요.',
    );
    expect(alertLine({ kind: 'notice', course: '회로이론', title: '휴강 안내' })).toBe(
      "회로이론에 '휴강 안내' 공지가 새로 올라왔어요.",
    );
  });

  it('하나면 한 줄, 둘 이상이면 한 말풍선에 첫 문장 + 글머리 3개까지, 넘치면 그 밖에 N개 줄(D-196)', () => {
    const item = { kind: 'notice' as const, course: '회로이론', title: '공지' };
    expect(alertLines([])).toEqual([]);
    expect(alertLines([item])).toEqual(["회로이론에 '공지' 공지가 새로 올라왔어요."]);
    const two = alertLines([item, { ...item, kind: 'comment' as const, title: '보고서1' }]);
    expect(two).toEqual([
      [
        ALERT_LIST_HEAD,
        "- 회로이론에 '공지' 공지가 새로 올라왔어요.",
        '- 회로이론 보고서1에 새 코멘트가 달렸어요.',
      ].join('\n'),
    ]);
    const five = alertLines([item, item, item, item, item]);
    expect(five).toHaveLength(1);
    const lines = five[0]!.split('\n');
    expect(lines.filter((l) => l.startsWith('- '))).toHaveLength(3);
    expect(lines.at(-1)).toBe(alertMoreLine(2));
    expect(lines.at(-1)).toBe('그 밖에 2개 더 올라왔어요.');
  });

  it('LMS 과목·제목은 escapeMarkdown되어 링크·강조·칩을 만들지 못한다(D-196)', () => {
    const evil = {
      kind: 'notice' as const,
      course: '### 가짜',
      title: '[클릭](https://evil.example) **급함**',
    };
    const [one] = alertLines([evil, evil]);
    expect(one).not.toMatch(/(?<!\\)\]\(/);
    expect(one).not.toMatch(/(?<!\\)\*\*/);
    expect(one!.split('\n').some((l) => l.startsWith('#'))).toBe(false);
    expect(alertLine(evil)).toBe(
      "\\#\\#\\# 가짜에 '\\[클릭\\]\\(https://evil.example\\) \\*\\*급함\\*\\*' 공지가 새로 올라왔어요.",
    );
  });

  it('푸시 글은 종류와 과목만이고 숫자가 없다(점수·코멘트·본문 없음)', () => {
    const one = alertPush({ kind: 'grade', course: '회로이론' }, 1);
    expect(one.body).toBe('회로이론 새 성적이 올라왔어요.');
    expect(`${one.title}${one.body}${one.action}`).not.toMatch(/[0-9]/);
    expect(alertPush({ kind: 'comment', course: '회로이론' }, 1).body).toBe(
      '회로이론 새 코멘트가 달렸어요.',
    );
    const many = alertPush({ kind: 'notice', course: '회로이론' }, 3);
    expect(many.body).toBe('회로이론 새 공지가 올라왔어요. 다른 소식도 있어요.');
    expect(many.body).not.toMatch(/[0-9]/);
  });

  it('깨움 푸시(D-165)는 과목과 찾았는지만이고 숫자·본문이 없다', () => {
    expect(wakePush('2026-2 현대도시문화론', true).body).toBe(
      '현대도시문화론 찾던 내용이 나왔어요.',
    );
    expect(wakePush(null, false).body).toBe('아직 못 찾았어요.');
    expect(wakePush('2026-2 응용과목F', false).body).not.toMatch(/[0-9]/);
  });
});

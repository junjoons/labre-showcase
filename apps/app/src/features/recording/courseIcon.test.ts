import { describe, expect, it } from 'vitest';
import { COURSE_RULES, courseLook } from './courseIcon';

describe('courseLook', () => {
  it('시안 B+의 여섯 과목 이름이 정해진 아이콘·색 칸으로 매핑된다', () => {
    expect(courseLook('전자기학')).toEqual({ kind: 'course', icon: 'magnet', slot: 'k1' });
    expect(courseLook('회로이론')).toEqual({ kind: 'course', icon: 'zap', slot: 'k2' });
    expect(courseLook('과목A')).toEqual({ kind: 'course', icon: 'atom', slot: 'k3' });
    expect(courseLook('과목D')).toEqual({ kind: 'course', icon: 'sigma', slot: 'k4' });
    expect(courseLook('과목C')).toEqual({
      kind: 'course',
      icon: 'code',
      slot: 'k5',
    });
    expect(courseLook('기타')).toEqual({ kind: 'course', icon: 'book', slot: 'k0' });
  });

  it('추가 과목 이름·우선순위·영문 대소문자·공백을 규칙대로 처리한다', () => {
    expect(courseLook('공학수학')).toEqual({ kind: 'course', icon: 'sigma', slot: 'k4' });
    expect(courseLook('일반물리학및실험2')).toEqual({ kind: 'course', icon: 'atom', slot: 'k3' });
    expect(courseLook('전자회로')).toEqual({ kind: 'course', icon: 'zap', slot: 'k2' });
    expect(courseLook('국어')).toEqual({ kind: 'course', icon: 'book', slot: 'k0' });
    expect(courseLook('통계학')).toEqual({ kind: 'course', icon: 'book', slot: 'k0' });
    expect(courseLook('영어회화')).toEqual({ kind: 'course', icon: 'book', slot: 'k0' });
    expect(courseLook('CourseD II')).toEqual({ kind: 'course', icon: 'sigma', slot: 'k4' });
    expect(courseLook('일반 전자 물리 2')).toEqual({ kind: 'course', icon: 'atom', slot: 'k3' });
  });

  it('영문 낱말과 나머지 한글 낱말도 규칙표대로 맞는다', () => {
    expect(courseLook('Electric Circuit Analysis')).toEqual({
      kind: 'course',
      icon: 'zap',
      slot: 'k2',
    });
    expect(courseLook('General Physics')).toEqual({ kind: 'course', icon: 'atom', slot: 'k3' });
    expect(courseLook('Electromagnetism')).toEqual({ kind: 'course', icon: 'magnet', slot: 'k1' });
    expect(courseLook('Magnetic Fields')).toEqual({ kind: 'course', icon: 'magnet', slot: 'k1' });
    expect(courseLook('자기학 개론')).toEqual({ kind: 'course', icon: 'magnet', slot: 'k1' });
    expect(courseLook('적분방정식')).toEqual({ kind: 'course', icon: 'sigma', slot: 'k4' });
    expect(courseLook('Discrete Math')).toEqual({ kind: 'course', icon: 'sigma', slot: 'k4' });
    expect(courseLook('컴퓨터 구조')).toEqual({ kind: 'course', icon: 'code', slot: 'k5' });
    expect(courseLook('프로그래밍 기초')).toEqual({ kind: 'course', icon: 'code', slot: 'k5' });
    expect(courseLook('파이썬 코딩')).toEqual({ kind: 'course', icon: 'code', slot: 'k5' });
    expect(courseLook('Intro to Computing')).toEqual({ kind: 'course', icon: 'code', slot: 'k5' });
    expect(courseLook('Systems Programming')).toEqual({ kind: 'course', icon: 'code', slot: 'k5' });
  });

  it('과목이 없다고 보는 입력은 모두 none을 돌려준다', () => {
    const emptyInputs: Array<string | null | undefined> = [
      null,
      undefined,
      '',
      '   ',
      '\t\n ',
      '과목 없음',
      ' 과목 없음 ',
      '-',
      ' - ',
    ];
    for (const input of emptyInputs) {
      expect(courseLook(input)).toEqual({ kind: 'none' });
    }
  });

  it('200자짜리 긴 이름과 이모지·특수문자 이름도 예외 없이 처리한다', () => {
    const longOther = '가'.repeat(200);
    expect(longOther.length).toBe(200);
    expect(courseLook(longOther)).toEqual({ kind: 'course', icon: 'book', slot: 'k0' });

    const longMatch = `${'가'.repeat(198)}물리`;
    expect(longMatch.length).toBe(200);
    expect(courseLook(longMatch)).toEqual({ kind: 'course', icon: 'atom', slot: 'k3' });

    expect(courseLook('📚✨!@#$%^&*()_+=[]{}|;:,./<>?')).toEqual({
      kind: 'course',
      icon: 'book',
      slot: 'k0',
    });
    expect(courseLook('⚡ 전자·회로 [A반] #1')).toEqual({
      kind: 'course',
      icon: 'zap',
      slot: 'k2',
    });
  });

  it('순수 함수로서 같은 입력은 늘 같은 결과를 돌려준다', () => {
    const samples: Array<string | null | undefined> = [
      null,
      undefined,
      '과목 없음',
      '전자기학',
      '과목A',
      'CourseD II',
      '기타',
    ];
    for (const sample of samples) {
      const first = courseLook(sample);
      const second = courseLook(sample);
      expect(second).toEqual(first);
    }
  });

  it('COURSE_RULES의 모든 낱말은 비어 있지 않고 소문자·공백 없음 형식이다', () => {
    expect(COURSE_RULES.length).toBeGreaterThan(0);
    for (const rule of COURSE_RULES) {
      expect(rule.keywords.length).toBeGreaterThan(0);
      for (const word of rule.keywords) {
        expect(word.length).toBeGreaterThan(0);
        expect(word).toBe(word.toLowerCase());
        expect(word).not.toMatch(/\s/);
      }
    }
  });
});

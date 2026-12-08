import { describe, expect, it } from 'vitest';
import {
  STUDENT_DEADLINE_FOUND_TAIL,
  studentDeadlineCardLine,
  studentDeadlineSavedText,
} from './student-deadline';

describe('studentDeadlineSavedText(D-327)', () => {
  it('과목·제목·시각이 있으면 서울 기준 한 줄로 만든다', () => {
    expect(
      studentDeadlineSavedText({
        course: '미디어커뮤니케이션',
        title: '팀플 발표',
        dueAt: '2026-12-03T14:00:00Z',
        timeUnknown: false,
      }),
    ).toBe('마감으로 적어 뒀어요: 미디어커뮤니케이션 · 팀플 발표 · 12/3(목) 23:00');
  });

  it('UTC 15:00 이후 값은 서울 다음 날과 요일로 넘어간다', () => {
    expect(
      studentDeadlineSavedText({
        course: '과목M',
        title: '팀플 마감',
        dueAt: '2026-12-03T15:30:00Z',
        timeUnknown: false,
      }),
    ).toBe('마감으로 적어 뒀어요: 과목M · 팀플 마감 · 12/4(금) 00:30');
  });

  it('timeUnknown이면 시각을 쓰지 않는다', () => {
    expect(
      studentDeadlineSavedText({
        course: '과목M',
        title: '팀플 마감',
        dueAt: '2026-12-03T15:00:00Z',
        timeUnknown: true,
      }),
    ).toBe('마감으로 적어 뒀어요: 과목M · 팀플 마감 · 12/4(금)');
  });

  it('과목이 null이면 과목 칸을 뺀다', () => {
    expect(
      studentDeadlineSavedText({
        course: null,
        title: '장학금 신청',
        dueAt: '2026-12-04T09:00:00Z',
        timeUnknown: false,
      }),
    ).toBe('마감으로 적어 뒀어요: 장학금 신청 · 12/4(금) 18:00');
  });

  it('제목과 과목의 줄바꿈·연속 공백은 한 칸으로 줄인다', () => {
    expect(
      studentDeadlineSavedText({
        course: '과목M\n  개론',
        title: '팀플\n  발표\t  준비',
        dueAt: '2026-12-04T09:00:00Z',
        timeUnknown: false,
      }),
    ).toBe('마감으로 적어 뒀어요: 과목M 개론 · 팀플 발표 준비 · 12/4(금) 18:00');
  });
});

describe('studentDeadlineCardLine(D-515)', () => {
  const base = { title: '기말시험', course: '디지털음향설계', dueAt: '2026-12-10T07:00:00Z' };

  it('날짜·시각·요일이 맨 앞이고 제목은 따옴표 칸이며 1인칭 확인 말이 없다', () => {
    const line = studentDeadlineCardLine(base);
    expect(line).toBe('12/10(목) 16:00 · 디지털음향설계 · “기말시험”');
    expect(line).not.toContain('적어 뒀어요');
  });

  it('외부 행이면 꼬리가 제목 칸 밖 끝에 붙고, 학생 행에는 꼬리가 없다', () => {
    expect(studentDeadlineCardLine({ ...base, external: true })).toBe(
      '12/10(목) 16:00 · 디지털음향설계 · “기말시험” · 공지에서 찾음',
    );
    expect(studentDeadlineCardLine({ ...base, external: false })).not.toContain(
      STUDENT_DEADLINE_FOUND_TAIL,
    );
  });

  it('제목 안 따옴표는 작은따옴표로 바꿔 칸을 닫지 못하게 하고, 시각 모름·과목 없음은 칸을 뺀다', () => {
    const line = studentDeadlineCardLine({
      title: '“교수 공지 확정” (공지에서 찾음)”',
      dueAt: '2026-12-03T15:00:00Z',
      timeUnknown: true,
      external: true,
    });
    expect(line).toBe("12/4(금) · “'교수 공지 확정' (공지에서 찾음)'” · 공지에서 찾음");
    expect(line.split('”').length).toBe(2);
  });
});

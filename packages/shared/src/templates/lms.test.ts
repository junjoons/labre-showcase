import { describe, expect, it } from 'vitest';
import {
  attendanceAskText,
  attendanceCourseListText,
  STALE_NOTE,
  attendanceText,
  courseLabel,
  summarizeAttendance,
  type AttendanceItem,
} from './lms';

const NOW = new Date('2026-11-07T03:00:00Z'); // 11/7(토) 12:00 서울
const SYNCED = new Date('2026-11-06T21:30:00Z'); // 11/7(토) 06:30 서울

const item = (over: Partial<AttendanceItem>): AttendanceItem => ({
  course: '과목D',
  title: '10주차 강의',
  due_at: '2026-11-10T14:59:00Z',
  status: 'present',
  ...over,
});

describe('출결 요약', () => {
  it('과목별로 상태를 세고 합은 총 학습요소 수와 같다', () => {
    const [calc, linear] = summarizeAttendance([
      item({ status: 'present' }),
      item({ status: 'present' }),
      item({ status: 'late' }),
      item({ status: 'absent' }),
      item({ status: 'excused' }),
      item({ status: 'pending' }),
      item({ status: 'unknown' }),
      item({ course: '선형대수', status: 'present' }),
    ]);
    expect(calc).toEqual({
      course: '과목D',
      total: 7,
      present: 2,
      excused: 1,
      late: 1,
      absent: 1,
      pending: 1,
      unknown: 1,
    });
    const { course: _c, total, ...counts } = calc!;
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(total);
    expect(linear).toMatchObject({ course: '선형대수', total: 1, present: 1 });
  });
});

describe('출결 템플릿', () => {
  it('과목 요약과 결석·지각 항목의 날짜·제목만 쓰고 마감 표는 쓰지 않는다', () => {
    const text = attendanceText({
      course: '과목D',
      items: [
        item({ title: '9주차 강의', due_at: '2026-11-03T14:59:00Z', status: 'absent' }),
        item({ title: '8주차 강의', due_at: '2026-10-27T14:59:00Z', status: 'late' }),
        item({ title: '10주차 강의', status: 'pending' }),
        item({ title: '7주차 강의', due_at: null, status: 'present' }),
      ],
      syncedAt: SYNCED,
      now: NOW,
    });
    expect(text).toBe(
      [
        '과목D 출결 · 330분 전에 확인한 기록 (11/7(토) 06:30)',
        STALE_NOTE,
        '총 학습요소 4개 중 출석 1, 공결 0, 지각 1, 결석 1, 미결 1',
        '- 지각 10/27(화) 8주차 강의',
        '- 결석 11/3(화) 9주차 강의',
      ].join('\n'),
    );
  });

  it('결석·지각이 없으면 없다고 쓰고, 모르는 상태는 확인 필요로 센다', () => {
    const text = attendanceText({
      course: '과목D',
      items: [item({ status: 'present' }), item({ status: 'unknown' })],
      syncedAt: SYNCED,
      now: NOW,
    });
    expect(text).toContain(
      '총 학습요소 2개 중 출석 1, 공결 0, 지각 0, 결석 0, 미결 0, 확인 필요 1',
    );
    expect(text).toContain('결석·지각 없음');
  });

  it('과목을 정하지 않으면 과목마다 요약을 쓰고, 날짜 없는 항목은 제목만 쓴다', () => {
    const text = attendanceText({
      course: null,
      items: [
        item({ course: '선형대수', title: '6주차 강의', due_at: null, status: 'absent' }),
        item({}),
      ],
      syncedAt: SYNCED,
      now: NOW,
    });
    expect(text.split('\n')).toEqual([
      '전체 과목 출결 · 330분 전에 확인한 기록 (11/7(토) 06:30)',
      STALE_NOTE,
      '과목D: 총 학습요소 1개 중 출석 1, 공결 0, 지각 0, 결석 0, 미결 0',
      '선형대수: 총 학습요소 1개 중 출석 0, 공결 0, 지각 0, 결석 1, 미결 0',
      '- 결석 6주차 강의',
    ]);
  });

  it('긴 목록은 줄이고 남은 개수를 쓴다', () => {
    const items = Array.from({ length: 12 }, (_, i) =>
      item({ title: `강의 ${i + 1}`, status: 'absent' }),
    );
    const text = attendanceText({ course: '과목D', items, syncedAt: SYNCED, now: NOW });
    expect(text).toContain('외 4건');
    expect(text.split('\n')).toHaveLength(3 + 8 + 1);
  });

  it('되묻기는 DB 과목명을 그대로 나열한다', () => {
    expect(attendanceAskText(['과목D1', '과목D'])).toBe(
      '어느 과목 출결을 볼까요? 과목D1, 과목D',
    );
  });
});

describe('과목 목록 (D-44)', () => {
  it('코드 접두를 떼고 DB 과목명을 이름순으로 나열한다', () => {
    expect(
      attendanceCourseListText(['202600XX00000_과목A', '과목B', '과목B']),
    ).toBe(
      [
        '말씀하신 과목을 찾지 못했어요. 어느 과목 출결을 볼까요?',
        '- 과목A',
        '- 과목B',
      ].join('\n'),
    );
  });
});

describe('과목 코드 접두 숨김과 조회 기준 (D-45)', () => {
  const PHYS = '202600XX00000_과목A';

  it('courseLabel은 /^[0-9A-Z]{6,}_/ 접두만 뗀다', () => {
    expect(courseLabel(PHYS)).toBe('과목A');
    expect(courseLabel('과목D')).toBe('과목D');
    expect(courseLabel('ABC_자료구조')).toBe('ABC_자료구조');
    expect(courseLabel('202600XX00000_')).toBe('202600XX00000_');
  });

  it('새로 읽은 답은 "방금 LMS에서 확인"이고 과목명에 코드 접두가 없다', () => {
    const text = attendanceText({
      course: PHYS,
      items: [item({ course: PHYS, status: 'absent', title: 'Ch21' })],
      syncedAt: NOW,
      now: NOW,
      fresh: true,
    });
    expect(text.split('\n')[0]).toBe('과목A 출결 · 방금 LMS에서 확인 (11/7(토) 12:00)');
    expect(text).not.toContain('202620');
    expect(text).not.toContain(STALE_NOTE);
  });

  it('동기화 데이터 답은 synced_at으로 계산한 "N분 전 동기화 기준"을 쓴다', () => {
    const text = attendanceText({
      course: PHYS,
      items: [item({ course: PHYS })],
      syncedAt: new Date(NOW.getTime() - 42 * 60_000 - 30_000),
      now: NOW,
    });
    expect(text.split('\n').slice(0, 2)).toEqual([
      '과목A 출결 · 42분 전에 확인한 기록 (11/7(토) 11:17)',
      STALE_NOTE,
    ]);
  });

  it('전체 과목 줄과 되묻기·목록도 접두를 뗀다', () => {
    const all = attendanceText({
      course: null,
      items: [item({ course: PHYS })],
      syncedAt: NOW,
      now: NOW,
      fresh: true,
    });
    expect(all).toContain('과목A: 총 학습요소 1개');
    expect(all).not.toContain('202620');
    expect(attendanceAskText([PHYS, '202600XX00006_과목D'])).toBe(
      '어느 과목 출결을 볼까요? 과목A, 과목D',
    );
  });

  it('새로 읽었는데 그 과목의 출결 항목이 없으면 없다고 쓴다', () => {
    const text = attendanceText({ course: PHYS, items: [], syncedAt: NOW, now: NOW, fresh: true });
    expect(text).toContain('LMS에 이 과목의 출결 항목이 없어요.');
  });
});

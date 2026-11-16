import { describe, expect, it } from 'vitest';
import {
  attendanceAskText,
  attendanceCourseListText,
  STALE_NOTE,
  attendanceItemLine,
  attendanceText,
  courseLabel,
  shortAttendanceTitle,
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
  it('과목 요약과 결석·지각 항목을 최근 순으로 쓰고 마감 표는 쓰지 않는다', () => {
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
        '',
        '### 📘 과목D',
        '출석 1 · 지각 1 · 결석 1 · 미결 1 (학습요소 4개)',
        '- 11/3(화) 영상 결석 9주차',
        '- 10/27(화) 영상 지각 8주차',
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
    expect(text).toContain('출석 1 · 지각 0 · 결석 0 · 확인 필요 1 (학습요소 2개)');
    expect(text).toContain('결석·지각 없음');
  });

  it('과목을 정하지 않으면 과목마다 요약을 쓰고, 날짜 없는 항목은 날짜 없이 쓴다', () => {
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
      '',
      '### 📘 과목D',
      '출석 1 · 지각 0 · 결석 0 (학습요소 1개)',
      '',
      '### 📘 선형대수',
      '출석 0 · 지각 0 · 결석 1 (학습요소 1개)',
      '- 영상 결석 6주차',
    ]);
  });

  it('긴 목록은 줄이고 남은 개수를 쓴다', () => {
    const items = Array.from({ length: 12 }, (_, i) =>
      item({ title: `강의 ${i + 1}`, status: 'absent' }),
    );
    const text = attendanceText({ course: '과목D', items, syncedAt: SYNCED, now: NOW });
    expect(text).toContain('외 7건');
    expect(text.split('\n')).toHaveLength(5 + 5 + 1);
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
    expect(all).toContain('### 📘 과목A\n출석 1 · 지각 0 · 결석 0 (학습요소 1개)');
    expect(all).not.toContain('202620');
    expect(attendanceAskText([PHYS, '202600XX00006_과목D'])).toBe(
      '어느 과목 출결을 볼까요? 과목A, 과목D',
    );
  });

  it('과목명과 짧은 표시는 escapeMarkdown하고, 과목 칩은 하나뿐이다(D-196)', () => {
    const evil = '202600XX00007_[가짜](https://evil.example) **과목**';
    const text = attendanceText({
      course: evil,
      items: [item({ course: evil, title: '**굵게** [x](y)', status: 'absent' })],
      syncedAt: NOW,
      now: NOW,
      fresh: true,
    });
    expect(text).not.toMatch(/(?<!\\)\]\(/);
    expect(text).not.toMatch(/(?<!\\)\*\*/);
    expect(text.split('\n')[0]).toBe(
      '\\[가짜\\]\\(https://evil.example\\) \\*\\*과목\\*\\* 출결 · 방금 LMS에서 확인 (11/7(토) 12:00)',
    );
    expect(text.split('\n').filter((l) => l.startsWith('### '))).toHaveLength(1);
    // 평가 C7이 읽는 '결석 N' 꼴
    expect([...text.matchAll(/결석\s?(\d+)/g)].map((m) => Number(m[1]))).toEqual([1]);
  });

  it('새로 읽었는데 그 과목의 출결 항목이 없으면 없다고 쓴다', () => {
    const text = attendanceText({ course: PHYS, items: [], syncedAt: NOW, now: NOW, fresh: true });
    expect(text).toContain('LMS에 이 과목의 출결 항목이 없어요.');
  });
});

describe('출결 항목 문구 정리 (D-52)', () => {
  // 실기기에서 본 제목 모양(이름은 지어낸 것)
  const CLASS_TITLE = '03/05(목) 03/05(목) 김가나 / Kim, Gana';
  const VIDEO_TITLE = 'Ch21 (과목A)_2026';

  it.each([
    ['Ch21 (과목A)_2026', 'Ch21'],
    ['Ch.7 (과목D)_2026', 'Ch.7'],
    ['3주차 2차시 (선형대수)_2026', '3주차 2차시'],
    ['03/07(토) Ch21 (과목A)_2026', 'Ch21'],
    ['Ch21 김가나 / Kim, Gana', 'Ch21'],
    ['보충 영상 (자료구조)_2026', '보충 영상'],
    ['매우 길고 긴 보충 영상 제목이 계속 이어지는 경우', '매우 길고 긴 보충 영상 제…'],
    ['(과목A)_2026', ''],
  ])('영상 제목 "%s"의 짧은 표시는 "%s"', (title, short) => {
    expect(shortAttendanceTitle(title)).toBe(short);
  });

  it('출석부 항목은 날짜·종류·상태만 쓰고 사람 이름과 되풀이된 날짜는 나오지 않는다', () => {
    const line = attendanceItemLine(
      item({ title: CLASS_TITLE, due_at: '2026-03-05T00:30:00Z', status: 'absent' }),
      NOW,
    );
    expect(line).toBe('3/5(목) 수업 결석');
    expect(line).not.toMatch(/김가나|Kim|Gana/);
  });

  it('영상 항목은 짧은 표시를 뒤에 붙이고 과목·학기 꼬리를 뗀다', () => {
    expect(
      attendanceItemLine(
        item({ title: VIDEO_TITLE, due_at: '2026-03-07T14:59:00Z', status: 'absent' }),
        NOW,
      ),
    ).toBe('3/7(토) 영상 결석 Ch21');
    expect(
      attendanceItemLine(item({ title: VIDEO_TITLE, status: 'late', due_at: null }), NOW),
    ).toBe('영상 지각 Ch21');
  });

  it('이름이 영문뿐인 출석부 제목도 쓰지 않는다', () => {
    const line = attendanceItemLine(
      item({ title: 'Kim, Gana / 김가나 교수님', due_at: null, status: 'late' }),
      NOW,
    );
    expect(line).not.toMatch(/김가나|Kim|Gana/);
  });

  it('출결 답 전체에 사람 이름이 없고 요약 줄은 그대로다', () => {
    const text = attendanceText({
      course: '과목A',
      items: [
        item({ title: CLASS_TITLE, due_at: '2026-03-05T00:30:00Z', status: 'absent' }),
        item({ title: VIDEO_TITLE, due_at: '2026-03-07T14:59:00Z', status: 'absent' }),
        item({ title: 'Ch22 (과목A)_2026', status: 'present' }),
      ],
      syncedAt: NOW,
      now: NOW,
      fresh: true,
    });
    expect(text.split('\n')).toEqual([
      '과목A 출결 · 방금 LMS에서 확인 (11/7(토) 12:00)',
      '',
      '### 📘 과목A',
      '출석 1 · 지각 0 · 결석 2 (학습요소 3개)',
      '- 3/5(목) 수업 결석',
      '- 3/7(토) 영상 결석 Ch21',
    ]);
    expect(text).not.toMatch(/김가나|Kim|Gana|_2026|\(과목A\)/);
  });
});

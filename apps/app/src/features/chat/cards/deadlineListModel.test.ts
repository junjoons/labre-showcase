import { describe, expect, it } from 'vitest';
import {
  deadlineListText,
  type DeadlineRow,
} from '../../../../../../packages/shared/src/templates/answers';
import {
  deadlineListChip,
  deadlineListView,
  deadlineRowView,
  deadlineStatus,
  parseDeadlineList,
} from './deadlineListModel';

// 서울 2026-12-08(화) 10:00
const NOW = new Date('2026-12-08T01:00:00Z');
const LMS = 'https://learning.hanyang.ac.kr/courses';

const row = (over: Partial<DeadlineRow> & { title: string; due_at: string }): DeadlineRow => ({
  course: '회로이론',
  ...over,
});

describe('parseDeadlineList(실제 deadlineListText 출력 기준)', () => {
  it('by_due: 지난 마감·오늘·내일·그 뒤 구역과 링크·과목·시각·D-day·지났어요·새로·영상·오늘 열림을 읽는다', () => {
    const overdueItem = row({
      title: '과목D 과제 2',
      course: '과목D',
      due_at: '2026-12-05T14:59:00Z',
      type: 'assignment',
      url: `${LMS}/10/assignments/1`,
    });
    const todayItem = row({
      title: '테브난 등가회로',
      course: '회로이론',
      due_at: '2026-12-08T14:59:00Z',
      type: 'assignment',
      url: `${LMS}/11/assignments/2`,
    });
    const tomorrowItem = row({
      title: '보고서 2',
      course: '전자기학',
      due_at: '2026-12-09T14:59:00Z',
      type: 'assignment',
      due_time_unknown: true,
    });
    const laterItem = row({
      title: '12주차 강의',
      course: '신호와시스템',
      due_at: '2026-12-12T14:59:00Z',
      minutes: 35,
      opens_at: '2026-12-08T00:00:00Z',
      url: `${LMS}/12/modules/items/3`,
    });

    const { text } = deadlineListText({
      view: 'by_due',
      items: [todayItem, tomorrowItem, laterItem],
      overdue: [overdueItem],
      now: NOW,
      isNew: (r) => r.title === '테브난 등가회로',
    });

    const parsed = parseDeadlineList(text);
    expect(parsed).not.toBeNull();
    expect(parsed!.footer).toEqual([]);
    expect(parsed!.sections.map((s) => [s.key, s.label, s.count, s.items.length])).toEqual([
      ['overdue', '지난 마감', 1, 1],
      ['today', '오늘', 1, 1],
      ['tomorrow', '내일', 1, 1],
      ['later', '그 뒤', 1, 1],
    ]);

    expect(parsed!.sections[0]!.items[0]).toEqual({
      title: '과목D 과제 2',
      url: `${LMS}/10/assignments/1`,
      course: '과목D',
      dueText: '~12/5(토) 23:59',
      dday: '지났어요',
      tags: [],
    });
    expect(parsed!.sections[1]!.items[0]).toEqual({
      title: '테브난 등가회로',
      url: `${LMS}/11/assignments/2`,
      course: '회로이론',
      dueText: '~12/8(화) 23:59',
      dday: 'D-day',
      tags: ['새로'],
    });
    expect(parsed!.sections[2]!.items[0]).toEqual({
      title: '보고서 2',
      url: null,
      course: '전자기학',
      dueText: '~12/9(수)',
      dday: 'D-1',
      tags: [],
    });
    expect(parsed!.sections[3]!.items[0]).toEqual({
      title: '12주차 강의',
      url: `${LMS}/12/modules/items/3`,
      course: '신호와시스템',
      dueText: '~12/12(토) 23:59',
      dday: 'D-4',
      tags: ['영상 35분', '오늘 열림'],
    });
  });

  it('by_course: 과목별 구역, 과목 없는 항목의 머리 없는 구역, 과목 각주(footer)를 읽는다', () => {
    const { text } = deadlineListText({
      view: 'by_course',
      items: [
        row({
          title: '과제 1',
          course: '회로이론',
          due_at: '2026-12-09T14:59:00Z',
          url: `${LMS}/1/assignments/10`,
        }),
        row({
          title: '퀴즈 2',
          course: '디지털논리설계(1)',
          due_at: '2026-12-10T01:00:00Z',
          url: `${LMS}/2/assignments/20`,
        }),
        row({
          title: '개인 할 일',
          course: null,
          due_at: '2026-12-11T14:59:00Z',
        }),
      ],
      emptyCourses: ['도시문화'],
      label: '이번 주',
      now: NOW,
    });

    const parsed = parseDeadlineList(text);
    expect(parsed).not.toBeNull();
    expect(parsed!.sections.map((s) => [s.key, s.label, s.count, s.items.length])).toEqual([
      ['course', '회로이론', 1, 1],
      ['course', '디지털논리설계(1)', 1, 1],
      [null, null, null, 1],
    ]);
    expect(parsed!.sections[0]!.items[0]).toMatchObject({
      title: '과제 1',
      url: `${LMS}/1/assignments/10`,
      course: null,
      dday: 'D-1',
    });
    expect(parsed!.sections[1]!.items[0]).toMatchObject({
      title: '퀴즈 2',
      course: null,
      dday: 'D-2',
    });
    expect(parsed!.sections[2]!.items[0]).toMatchObject({
      title: '개인 할 일',
      course: null,
      dday: 'D-3',
    });
    expect(parsed!.footer).toEqual(['도시문화는 이번 주 남은 게 없어요.']);
  });

  it('by_type: 과제·토론·출결 영상·그 밖의 마감 네 종류 구역을 읽는다', () => {
    const { text } = deadlineListText({
      view: 'by_type',
      items: [
        row({
          title: '레포트 1',
          course: '회로이론',
          type: 'assignment',
          due_at: '2026-12-09T14:59:00Z',
          url: `${LMS}/1/assignments/1`,
        }),
        row({
          title: '윤리 주제',
          course: '공학윤리',
          type: 'discussion',
          due_at: '2026-12-10T14:59:00Z',
          url: `${LMS}/2/discussion_topics/2`,
        }),
        row({
          title: '11주차 영상',
          course: '신호와시스템',
          minutes: 28,
          due_at: '2026-12-11T14:59:00Z',
          url: `${LMS}/3/modules/items/3`,
        }),
        row({
          title: '중간 퀴즈',
          course: '전자기학',
          due_at: '2026-12-12T14:59:00Z',
        }),
      ],
      now: NOW,
    });

    const parsed = parseDeadlineList(text);
    expect(parsed).not.toBeNull();
    expect(parsed!.sections.map((s) => [s.key, s.label, s.count])).toEqual([
      ['assignment', '과제', 1],
      ['discussion', '토론', 1],
      ['video', '출결 영상', 1],
      ['other', '그 밖의 마감', 1],
    ]);
    expect(parsed!.sections[1]!.items[0]).toMatchObject({
      title: '토론: 윤리 주제',
      course: '공학윤리',
      url: `${LMS}/2/discussion_topics/2`,
      dday: 'D-2',
    });
    expect(parsed!.sections[2]!.items[0]).toMatchObject({
      title: '11주차 영상',
      course: '신호와시스템',
      tags: ['영상 28분'],
    });
  });

  it('기간이 비어 다음 마감 구역과 지난 마감 없음 줄이 함께 나오는 모양을 읽는다', () => {
    const { text } = deadlineListText({
      view: 'by_due',
      items: [],
      next: [
        row({
          title: '기말 프로젝트',
          course: '자료구조',
          due_at: '2026-12-20T14:59:00Z',
          url: `${LMS}/5/assignments/9`,
        }),
      ],
      overdue: [],
      now: NOW,
    });

    const parsed = parseDeadlineList(text);
    expect(parsed).not.toBeNull();
    expect(parsed!.sections).toHaveLength(1);
    expect(parsed!.sections[0]).toMatchObject({
      key: 'next',
      label: '다음 마감',
      count: 1,
    });
    expect(parsed!.sections[0]!.items[0]).toMatchObject({
      title: '기말 프로젝트',
      course: '자료구조',
      dday: 'D-12',
    });
    expect(parsed!.footer).toEqual(['지난 마감은 없어요.']);
  });

  it('외 N건 줄과 받아 둔 목록 줄(staleMinutes)을 footer에 글자 그대로 담는다', () => {
    const items = Array.from({ length: 12 }, (_, i) =>
      row({
        title: `과제 ${i + 1}`,
        course: '회로이론',
        due_at: `2026-12-${String(10 + Math.floor(i / 2)).padStart(2, '0')}T14:59:00Z`,
      }),
    );
    const { text } = deadlineListText({
      view: 'by_due',
      items: [
        row({ title: '오늘 과제', course: '회로이론', due_at: '2026-12-08T14:59:00Z' }),
        ...items,
      ],
      staleMinutes: 14,
      now: NOW,
    });

    const parsed = parseDeadlineList(text);
    expect(parsed).not.toBeNull();
    expect(parsed!.sections.map((s) => [s.key, s.items.length])).toEqual([
      ['today', 1],
      ['later', 9],
    ]);
    expect(parsed!.footer).toEqual(['외 3건', '14분 전에 받아 둔 목록이에요.']);
  });

  it('출결 영상 묶음 줄(by_due 과목 있음·by_course 과목 없음)을 개별 항목과 링크로 읽는다', () => {
    const videos = [1, 2, 3].map((n) =>
      row({
        title: `10주차 ${n}차시`,
        course: '신호와시스템',
        minutes: 25,
        due_at: '2026-12-09T14:59:00Z',
        url: `${LMS}/7/modules/items/${n}`,
      }),
    );

    const byDue = parseDeadlineList(
      deadlineListText({ view: 'by_due', items: videos, now: NOW }).text,
    );
    expect(byDue).not.toBeNull();
    expect(byDue!.sections).toHaveLength(1);
    expect(byDue!.sections[0]).toMatchObject({ key: 'tomorrow', label: '내일', count: 3 });
    expect(byDue!.sections[0]!.items).toEqual([
      {
        title: '10주차 1차시',
        url: `${LMS}/7/modules/items/1`,
        course: '신호와시스템',
        dueText: '~12/9(수) 23:59',
        dday: 'D-1',
        tags: ['출결 영상'],
      },
      {
        title: '10주차 2차시',
        url: `${LMS}/7/modules/items/2`,
        course: '신호와시스템',
        dueText: '~12/9(수) 23:59',
        dday: 'D-1',
        tags: ['출결 영상'],
      },
      {
        title: '10주차 3차시',
        url: `${LMS}/7/modules/items/3`,
        course: '신호와시스템',
        dueText: '~12/9(수) 23:59',
        dday: 'D-1',
        tags: ['출결 영상'],
      },
    ]);

    const byCourse = parseDeadlineList(
      deadlineListText({ view: 'by_course', items: videos, now: NOW }).text,
    );
    expect(byCourse).not.toBeNull();
    expect(byCourse!.sections[0]).toMatchObject({
      key: 'course',
      label: '신호와시스템',
      count: 3,
    });
    expect(byCourse!.sections[0]!.items.map((i) => [i.title, i.course, i.url])).toEqual([
      ['10주차 1차시', null, `${LMS}/7/modules/items/1`],
      ['10주차 2차시', null, `${LMS}/7/modules/items/2`],
      ['10주차 3차시', null, `${LMS}/7/modules/items/3`],
    ]);
  });

  it('제목과 과목 안의 괄호·대괄호·별표·밑줄 이스케이프를 링크 있음·없음 모두 푼다', () => {
    const trickyTitle = '과제 [1] (최종) *필독* _v2_';
    const trickyCourse = '디지털논리설계(1)';
    const { text } = deadlineListText({
      view: 'by_due',
      items: [
        row({
          title: trickyTitle,
          course: trickyCourse,
          due_at: '2026-12-08T14:59:00Z',
          url: `${LMS}/8/assignments/8`,
        }),
        row({
          title: trickyTitle,
          course: trickyCourse,
          due_at: '2026-12-09T14:59:00Z',
          url: null,
        }),
      ],
      now: NOW,
    });

    const parsed = parseDeadlineList(text);
    expect(parsed).not.toBeNull();
    expect(parsed!.sections[0]!.items[0]).toMatchObject({
      title: trickyTitle,
      url: `${LMS}/8/assignments/8`,
      course: trickyCourse,
    });
    expect(parsed!.sections[1]!.items[0]).toMatchObject({
      title: trickyTitle,
      url: null,
      course: trickyCourse,
    });
  });

  it('과목이 없는 항목(by_due)과 칩 줄 없이 항목 줄만 있는 글(그 뒤 단독)을 읽는다', () => {
    const { text } = deadlineListText({
      view: 'by_due',
      items: [
        row({
          title: '장학 서류 제출',
          course: null,
          due_at: '2026-12-15T14:59:00Z',
          url: `${LMS}/9/assignments/9`,
        }),
      ],
      now: NOW,
    });
    // 오늘·내일·지난 마감 없이 그 뒤뿐이면 칩 줄 없이 항목 줄만 나온다
    expect(text.startsWith('- ')).toBe(true);

    const parsed = parseDeadlineList(text);
    expect(parsed).not.toBeNull();
    expect(parsed!.sections).toEqual([
      {
        key: null,
        label: null,
        count: null,
        items: [
          {
            title: '장학 서류 제출',
            url: `${LMS}/9/assignments/9`,
            course: null,
            dueText: '~12/15(화) 23:59',
            dday: 'D-7',
            tags: [],
          },
        ],
      },
    ]);
  });

  it('미래에 열리는 (예정) 항목을 읽는다', () => {
    const { text } = deadlineListText({
      view: 'by_due',
      items: [
        row({
          title: '기말 과제',
          course: '회로이론',
          type: 'assignment',
          opens_at: '2026-12-10T00:00:00Z',
          due_at: '2026-12-15T14:59:00Z',
          url: `${LMS}/1/assignments/99`,
        }),
      ],
      now: NOW,
    });

    const parsed = parseDeadlineList(text);
    expect(parsed).not.toBeNull();
    expect(parsed!.sections[0]!.items[0]).toEqual({
      title: '기말 과제',
      url: `${LMS}/1/assignments/99`,
      course: '회로이론',
      dueText: '12/10(목) 열림 ~ 12/15(화) 23:59',
      dday: null,
      tags: ['예정'],
    });
  });

  it('칩 줄 없는 한 줄 글이나 항목이 없는 글·알 수 없는 형식은 null을 돌려 말풍선으로 남긴다', () => {
    expect(parseDeadlineList('마감 3건이에요.')).toBeNull();
    expect(parseDeadlineList('')).toBeNull();
    expect(parseDeadlineList('   ')).toBeNull();
    expect(parseDeadlineList('지난 마감은 없어요.')).toBeNull();
    expect(parseDeadlineList('### 📅 오늘 · 2개')).toBeNull();
    expect(parseDeadlineList('### 📅 오늘 · 1개\n- 알 수 없는 모양의 줄')).toBeNull();
    expect(
      parseDeadlineList('### 📅 오늘 · 1개\n- [제목](https://x.com/1) (알수없는꼬리)'),
    ).toBeNull();

    // 학생 맞춤 한 줄 형식은 글머리 모양이 달라 null로 폴백(글자 손실 없음)
    const custom = deadlineListText({
      view: 'by_course',
      items: [row({ title: '과제 1', due_at: '2026-12-09T14:59:00Z' })],
      line: '{title} | {due}',
      now: NOW,
    });
    expect(parseDeadlineList(custom.text)).toBeNull();
  });

  it('http(s)가 아닌 링크 주소는 버리고 제목만 남긴다', () => {
    const parsed = parseDeadlineList(
      '### 📅 오늘 · 1개\n- [클릭](javascript:alert(1)) (회로이론 · ~12/8(화) 23:59 · D-day)',
    );
    expect(parsed).not.toBeNull();
    expect(parsed!.sections[0]!.items[0]).toMatchObject({
      title: '클릭',
      url: null,
      course: '회로이론',
      dday: 'D-day',
    });
  });
});

describe('deadlineListChip & deadlineRowView', () => {
  it('D-day·D-1·지났어요는 dday 색, 그 밖은 회색(fill), 없으면 null', () => {
    expect(deadlineListChip('D-day')).toEqual({ label: 'D-day', tone: 'dday' });
    expect(deadlineListChip('D-1')).toEqual({ label: 'D-1', tone: 'dday' });
    expect(deadlineListChip('지났어요')).toEqual({ label: '지났어요', tone: 'dday' });
    expect(deadlineListChip('D-2')).toEqual({ label: 'D-2', tone: 'fill' });
    expect(deadlineListChip('D-10')).toEqual({ label: 'D-10', tone: 'fill' });
    expect(deadlineListChip(null)).toBeNull();
  });

  it('시각·날짜·과목·태그를 구역에 맞게 나눈다', () => {
    expect(
      deadlineRowView(
        {
          title: '과제 1',
          url: null,
          course: '회로이론',
          dueText: '~12/8(화) 23:59',
          dday: 'D-day',
          tags: ['새로'],
        },
        'today',
      ),
    ).toEqual({
      time: '23:59',
      chip: { label: 'D-day', tone: 'dday' },
      subline: '회로이론 · 새로',
    });

    expect(
      deadlineRowView(
        {
          title: '보고서 2',
          url: null,
          course: '전자기학',
          dueText: '~12/12(토) 23:59',
          dday: 'D-4',
          tags: [],
        },
        'later',
      ),
    ).toEqual({
      time: '23:59',
      chip: { label: 'D-4', tone: 'fill' },
      subline: '전자기학 · 12/12(토)',
    });

    expect(
      deadlineRowView(
        {
          title: '시각 미정 과제',
          url: null,
          course: null,
          dueText: '~12/12(토)',
          dday: 'D-4',
          tags: [],
        },
        'course',
      ),
    ).toEqual({
      time: '',
      chip: { label: 'D-4', tone: 'fill' },
      subline: '12/12(토)',
    });
  });
});

describe('deadlineListView / deadlineStatus (D-498)', () => {
  const overdue = row({
    title: '과목D 과제 2',
    course: '과목D',
    due_at: '2026-12-05T14:59:00Z',
    url: `${LMS}/10/assignments/1`,
  });
  const today = row({ title: '테브난 등가회로', due_at: '2026-12-08T14:59:00Z' });
  const tomorrow = row({ title: '보고서 2', course: '전자기학', due_at: '2026-12-09T14:59:00Z' });
  const later = row({
    title: '12주차 강의',
    course: '신호와시스템',
    due_at: '2026-12-12T14:59:00Z',
  });

  const parse = (view: 'by_due' | 'by_course' | 'by_type', all = false) => {
    const { text } = deadlineListText({
      view,
      items: [today, tomorrow, later],
      overdue: [overdue],
      all,
      now: NOW,
    });
    const parsed = parseDeadlineList(text);
    expect(parsed).not.toBeNull();
    return parsed!;
  };

  it('by_due는 구역 머리 없이 마감 순서대로 한 목록이다', () => {
    const v = deadlineListView(parse('by_due'));
    expect(v.flat).toBe(true);
    expect(v.groups).toHaveLength(1);
    expect(v.groups[0]!.key).toBeNull();
    expect(v.groups[0]!.label).toBeNull();
    expect(v.groups[0]!.rows.map((r) => r.title)).toEqual([
      '과목D 과제 2',
      '테브난 등가회로',
      '보고서 2',
      '12주차 강의',
    ]);
  });

  it('상태 매핑: 지난 마감 지났어요(od)·오늘 오늘·내일 내일·그 밖은 D-n', () => {
    expect(deadlineStatus('지났어요')).toEqual({ label: '지났어요', kind: 'od' });
    expect(deadlineStatus('D-day')).toEqual({ label: '오늘', kind: 'today' });
    expect(deadlineStatus('D-1')).toEqual({ label: '내일', kind: 'tomorrow' });
    expect(deadlineStatus('D-4')).toEqual({ label: 'D-4', kind: 'plain' });
    expect(deadlineStatus(null)).toBeNull();
    const rows = deadlineListView(parse('by_due')).groups[0]!.rows;
    expect(rows.map((r) => r.status?.label)).toEqual(['지났어요', '오늘', '내일', 'D-4']);
  });

  it('시각 글: 오늘 항목은 오늘 HH:MM, 그 밖은 M/D(요일) HH:MM, 보조 줄은 과목', () => {
    const rows = deadlineListView(parse('by_due')).groups[0]!.rows;
    expect(rows.map((r) => r.time)).toEqual([
      '12/5(토) 23:59',
      '오늘 23:59',
      '12/9(수) 23:59',
      '12/12(토) 23:59',
    ]);
    expect(rows[0]!.sub).toBe('과목D');
    expect(rows[1]!.sub).toBe('회로이론');
  });

  it('머리줄 건수는 보이는 줄 수 + 외 N건', () => {
    const many = Array.from({ length: 12 }, (_, i) =>
      row({
        title: `과제 ${i + 1}`,
        due_at: `2026-12-${String(10 + Math.floor(i / 2)).padStart(2, '0')}T14:59:00Z`,
      }),
    );
    const { text } = deadlineListText({
      view: 'by_due',
      items: [today, ...many],
      now: NOW,
    });
    const parsed = parseDeadlineList(text)!;
    expect(parsed.footer).toEqual(['외 3건']);
    const v = deadlineListView(parsed);
    expect(v.groups[0]!.rows).toHaveLength(10);
    expect(v.headerCount).toBe(13);
    expect(deadlineListView(parse('by_due')).headerCount).toBe(4);
    expect(deadlineListView(parsed, '이번 주').headerText).toBe('이번 주 마감 13건');
    expect(deadlineListView(parsed).headerText).toBe('마감 13건');
  });

  it('by_course·by_type은 구역을 유지하고 줄 규칙은 같다', () => {
    const byCourse = deadlineListView(parse('by_course'));
    expect(byCourse.flat).toBe(false);
    expect(byCourse.groups.map((g) => g.key)).toContain('course');
    expect(byCourse.groups.flatMap((g) => g.rows).map((r) => r.status?.kind)).toContain('od');

    const byType = deadlineListView(parse('by_type'));
    expect(byType.flat).toBe(false);
    expect(byType.groups.map((g) => g.key)).toContain('other');
    expect(byType.headerCount).toBe(4);
  });

  it('열림 ~ 범위 항목은 날짜를 보조 줄에 두고 오른쪽에는 시각만 둔다', () => {
    const v = deadlineListView({
      sections: [
        {
          key: 'later',
          label: '그 뒤',
          count: null,
          items: [
            {
              title: '강의',
              url: null,
              course: '신호와시스템',
              dueText: '12/8(화) 열림 ~ 12/12(토) 23:59',
              dday: 'D-4',
              tags: ['영상 35분'],
            },
          ],
        },
      ],
      footer: [],
    });
    expect(v.groups[0]!.rows[0]).toMatchObject({
      sub: '신호와시스템 · 12/8(화) 열림 ~ 12/12(토) · 영상 35분',
      time: '23:59',
    });
  });
});

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { QA_WEEK_LAST_SYNC, QA_WEEK_NOW } from '../../data/qaWeekFixture';
import type { DeadlineItem, WeekReminder } from '../../data/types';
import { SETTINGS_HREF } from '../nav/routes';
import { KIND_COLORS, KIND_ICON, ROW_TOKENS, SCHEDULE_COLORS } from '../week/scheduleTokens';
import {
  DETAIL_TOKENS,
  detailView,
  findReminderByRouteId,
  parseReminderId,
  reminderWeekStart,
} from './detailFields';

const read = (f: string) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');

const NOW = QA_WEEK_NOW; // 2026-12-07T13:45:00+09:00 (월)
const SYNC = QA_WEEK_LAST_SYNC; // 2026-12-07T09:25:00+09:00

function makeDeadline(over: Partial<DeadlineItem> = {}): DeadlineItem {
  return {
    id: 'dl-1',
    title: 'Tech AI - Capstone Group Project',
    course: 'Technology and AI: Utopia or Dystopia?',
    summaryTitle: '팀 발표 PPT와 대본 올리기',
    summaryWhat: '팀 발표 PPT와 발표 대본을 함께 올려요',
    summaryWhere: 'LMS 과제 칸 ‘Capstone Group Project’',
    ymd: '2026-12-10',
    time: '23:59',
    source: 'LMS',
    itemKind: 'assignment',
    tag: '일반',
    todo: '팀 발표 PPT와 발표 대본을 함께 올려요',
    why: '수강 중',
    originalUrl: 'https://lms.example.com/tech-ai/capstone',
    confidence: 0.97,
    ...over,
  };
}

function makeReminder(over: Partial<WeekReminder> = {}): WeekReminder {
  return {
    id: 'qa-wk-rem-book:at:2026-12-09T09:00:00.000Z',
    routineId: 'qa-wk-rem-book',
    seq: 1,
    title: '도서관 책 반납',
    ymd: '2026-12-09',
    time: '18:00',
    at: '2026-12-09T09:00:00.000Z',
    trigger: 'once',
    past: false,
    ...over,
  };
}

describe('detailView(D-524 시안 상태별 모델)', () => {
  it('안 지난 과제 D-3: 정리 제목·원래 제목·무엇을/어디에/언제까지(fill 딱지 + 일반 아랫줄)·sparkles 출처·초록 버튼', () => {
    const v = detailView(makeDeadline({ ymd: '2026-12-10', time: '23:59' }), NOW, SYNC);
    expect(v).toEqual({
      title: '팀 발표 PPT와 대본 올리기',
      kindTag: { kind: 'assignment', word: '과제' },
      course: 'Technology and AI: Utopia or Dystopia?',
      origTitle: 'Tech AI - Capstone Group Project',
      fields: [
        { label: '무엇을', value: '팀 발표 PPT와 발표 대본을 함께 올려요' },
        { label: '어디에', value: 'LMS 과제 칸 ‘Capstone Group Project’' },
        {
          label: '언제까지',
          value: '12/10(목) 23:59',
          tag: { text: 'D-3', tone: 'fill' },
          sub: '아직 안 냈어요',
          subTone: 'muted',
        },
      ],
      provenance: {
        icon: 'sparkles',
        text: 'LMS 과제 설명을 읽고 Labre가 제목을 정리했어요 · 오늘 09:25에 읽음',
      },
      cta: { label: 'LMS에서 열기', tone: 'primary', external: true },
      canReport: true,
    });
  });

  it('D-1 안 지난 과제는 dd 딱지와 급한(urgent) 아랫줄을 쓴다', () => {
    const v = detailView(makeDeadline({ ymd: '2026-12-08', time: '23:59' }), NOW, SYNC);
    const when = v.fields.find((f) => f.label === '언제까지');
    expect(when).toEqual({
      label: '언제까지',
      value: '12/8(화) 23:59',
      tag: { text: 'D-1', tone: 'dd' },
      sub: '아직 안 냈어요',
      subTone: 'urgent',
    });
  });

  it('오늘 토론 D-day: 토론 딱지, D-day dd 딱지, 아직 안 냈어요 urgent', () => {
    const v = detailView(
      makeDeadline({
        id: 'qa-wk-today-opioid',
        title: "America's opioid crisis: how prescription drugs sparked a national trauma",
        summaryTitle: '오피오이드 위기 토론 글 올리기',
        summaryWhat: '주제 글을 읽고 토론 게시판에 내 의견 글을 올려요',
        summaryWhere: 'LMS 토론 게시판',
        ymd: '2026-12-07',
        time: '23:59',
        itemKind: 'discussion',
      }),
      NOW,
      SYNC,
    );
    expect(v.kindTag).toEqual({ kind: 'discussion', word: '토론' });
    expect(v.origTitle).toBe(
      "America's opioid crisis: how prescription drugs sparked a national trauma",
    );
    expect(v.fields[2]).toEqual({
      label: '언제까지',
      value: '12/7(월) 23:59',
      tag: { text: 'D-day', tone: 'dd' },
      sub: '아직 안 냈어요',
      subTone: 'urgent',
    });
  });

  it('지난 안 낸 과제: 마감 지남(overdue) 딱지와 아직 안 냈어요(urgent)', () => {
    const v = detailView(
      makeDeadline({
        id: 'qa-wk-overdue-hw3',
        title: '과제3',
        course: '과목D',
        summaryTitle: '과제 3 풀이 올리기',
        summaryWhat: '과제 3 풀이를 파일로 올려요',
        summaryWhere: 'LMS 과제 칸 ‘과제3’',
        ymd: '2026-11-13',
        time: '23:59',
      }),
      NOW,
      SYNC,
    );
    expect(v.fields[2]).toEqual({
      label: '언제까지',
      value: '11/13(금) 23:59',
      tag: { text: '마감 지남', tone: 'overdue' },
      sub: '아직 안 냈어요',
      subTone: 'urgent',
    });
  });

  it('오늘 날짜라도 마감 시각이 이미 지났으면 마감 지남으로 본다', () => {
    const v = detailView(makeDeadline({ ymd: '2026-12-07', time: '09:00' }), NOW, SYNC);
    expect(v.fields[2]).toEqual({
      label: '언제까지',
      value: '12/7(월) 09:00',
      tag: { text: '마감 지남', tone: 'overdue' },
      sub: '아직 안 냈어요',
      subTone: 'urgent',
    });
  });

  it('낸 과제: 딱지 없이 아랫줄 제출 시각(accent) 하나만, UTC 자정 넘김도 서울 시각으로 변환', () => {
    const v = detailView(
      makeDeadline({
        id: 'qa-wk-done-lab14',
        title: '14주 실습과제',
        course: '과목C',
        summaryTitle: '14주 실습 코드 올리기',
        summaryWhat: undefined,
        summaryWhere: undefined,
        ymd: '2026-12-04',
        time: '23:59',
        submitted: true,
        submittedAt: '2026-12-04T14:37:00+09:00',
      }),
      NOW,
      SYNC,
    );
    expect(v.fields).toEqual([
      {
        label: '언제까지',
        value: '12/4(금) 23:59',
        sub: '12/4(금) 14:37에 냈어요',
        subTone: 'accent',
      },
    ]);
    expect(v.fields[0]?.tag).toBeUndefined();

    // UTC 12/4 15:30Z = 서울 12/5(토) 00:30
    const utcCross = detailView(
      makeDeadline({
        submitted: true,
        submittedAt: '2026-12-04T15:30:00Z',
        summaryWhat: undefined,
        summaryWhere: undefined,
      }),
      NOW,
    );
    expect(utcCross.fields[0]?.sub).toBe('12/5(토) 00:30에 냈어요');

    // submittedAt이 없으면 짧은 문구로 대체
    const noAt = detailView(
      makeDeadline({
        submitted: true,
        submittedAt: undefined,
        summaryWhat: undefined,
        summaryWhere: undefined,
      }),
      NOW,
    );
    expect(noAt.fields[0]?.sub).toBe('냈어요');
    expect(noAt.fields[0]?.subTone).toBe('accent');
  });

  it('마감일 없음(undated): ymd를 날짜 계산에 쓰지 않고 안내 문구·딱지 없음, 원문 주소 없으면 초록 버튼 없음', () => {
    const withUrl = detailView(
      makeDeadline({
        id: 'qa-wk-undated-lab15',
        title: '15주 실습과제',
        course: '과목C',
        summaryTitle: '15주 실습 코드 올리기',
        summaryWhat: undefined,
        summaryWhere: undefined,
        undated: true,
        ymd: '2026-01-01', // 잘못된 잔여 값이 있어도 무시해야 한다
        time: '09:00',
        originalUrl: 'https://lms.example.com/creative-computing/lab15',
      }),
      NOW,
      SYNC,
    );
    expect(withUrl.fields).toEqual([
      {
        label: '언제까지',
        value: 'LMS에 마감일이 없어요. 수업 공지를 확인해 보세요',
        sub: '아직 안 냈어요',
        subTone: 'muted',
      },
    ]);
    expect(withUrl.fields[0]?.tag).toBeUndefined();
    expect(withUrl.cta).toEqual({ label: 'LMS에서 열기', tone: 'primary', external: true });

    const withoutUrl = detailView(
      makeDeadline({
        undated: true,
        ymd: '',
        time: '',
        originalUrl: '',
        summaryWhat: undefined,
        summaryWhere: undefined,
      }),
      NOW,
    );
    expect(withoutUrl.cta).toBeUndefined();
  });

  it('정리 제목 없음: 원제를 제목으로 쓰고 origTitle·무엇을·어디에 생략(과목으로 대신 안 함), info 출처', () => {
    const v = detailView(
      makeDeadline({
        title: 'Final Project Report',
        course: '과목C',
        summaryTitle: undefined,
        summaryWhat: undefined,
        summaryWhere: undefined,
        ymd: '2026-12-17',
        time: '23:59',
      }),
      NOW,
      SYNC,
    );
    expect(v.title).toBe('Final Project Report');
    expect(v.origTitle).toBeUndefined();
    expect(v.fields).toEqual([
      {
        label: '언제까지',
        value: '12/17(목) 23:59',
        tag: { text: 'D-10', tone: 'fill' },
        sub: '아직 안 냈어요',
        subTone: 'muted',
      },
    ]);
    expect(v.provenance).toEqual({
      icon: 'info',
      text: '제목 정리 전이에요. LMS 원래 제목을 그대로 보여 드려요 · 오늘 09:25에 읽음',
    });

    // 동기화 시각 없으면 꼬리표 생략
    const noSync = detailView(
      makeDeadline({ summaryTitle: undefined, summaryWhat: undefined, summaryWhere: undefined }),
      NOW,
      null,
    );
    expect(noSync.provenance).toEqual({
      icon: 'info',
      text: '제목 정리 전이에요. LMS 원래 제목을 그대로 보여 드려요',
    });
  });

  it('정리 제목이 원제와 같으면 LMS 원래 제목 칸을 숨긴다', () => {
    const v = detailView(
      makeDeadline({
        title: '과목A 기말고사',
        summaryTitle: '과목A 기말고사',
      }),
      NOW,
      SYNC,
    );
    expect(v.title).toBe('과목A 기말고사');
    expect(v.origTitle).toBeUndefined();
  });

  it('출결 영상 과제는 과제 딱지와 LMS에서 보기 버튼을 쓴다', () => {
    const v = detailView(
      makeDeadline({
        id: 'qa-wk-week-video',
        title: '회로이론 15주차 강의 영상',
        course: '회로이론',
        summaryTitle: '15주차 강의 영상 끝까지 보기',
        summaryWhat: undefined,
        summaryWhere: undefined,
        itemKind: 'video',
        minutes: 52,
        ymd: '2026-12-11',
        time: '23:59',
      }),
      NOW,
      SYNC,
    );
    expect(v.kindTag).toEqual({ kind: 'assignment', word: '과제' });
    expect(v.cta).toEqual({ label: 'LMS에서 보기', tone: 'primary', external: true });
  });

  it('일정(학과 일정과 대화 등록 일정·구두 일정): 칸 이름은 언제, 제출 아랫줄 없음, 등록 경로 출처', () => {
    const dept = detailView(
      makeDeadline({
        id: 'qa-wk-week-exam',
        title: '과목A 기말고사',
        course: '과목A',
        summaryTitle: '과목A 기말고사',
        summaryWhat: undefined,
        summaryWhere: '1공학관 208호 · 305호 (이름순으로 나뉨)',
        ymd: '2026-12-10',
        time: '16:00',
        source: '학과',
        itemKind: undefined,
        originalUrl: 'https://dept.example.com/notice/physics2-final',
      }),
      NOW,
      SYNC,
    );
    expect(dept.kindTag).toEqual({ kind: 'event', word: '일정' });
    expect(dept.origTitle).toBeUndefined();
    expect(dept.fields).toEqual([
      { label: '어디에', value: '1공학관 208호 · 305호 (이름순으로 나뉨)' },
      { label: '언제', value: '12/10(목) 16:00', tag: { text: 'D-3', tone: 'fill' } },
    ]);
    expect(dept.provenance).toEqual({
      icon: 'info',
      text: '학과 공지에서 읽었어요 · 오늘 09:25에 읽음',
    });
    expect(dept.cta).toEqual({ label: '공지 원문 보기', tone: 'primary', external: true });
    expect(dept.canReport).toBe(true);

    const direct = detailView(
      makeDeadline({
        title: '조별 모임',
        course: undefined,
        summaryTitle: undefined,
        summaryWhat: undefined,
        summaryWhere: '백남학술정보관 3층',
        ymd: '2026-12-08',
        time: '14:00',
        source: '직접',
        itemKind: undefined,
        originalUrl: '',
      }),
      NOW,
      SYNC,
    );
    expect(direct.kindTag).toEqual({ kind: 'event', word: '일정' });
    expect(direct.course).toBeUndefined();
    expect(direct.fields).toEqual([
      { label: '어디에', value: '백남학술정보관 3층' },
      { label: '언제', value: '12/8(화) 14:00', tag: { text: 'D-1', tone: 'dd' } },
    ]);
    expect(direct.provenance).toEqual({ icon: 'info', text: '대화에서 등록했어요' });
    expect(direct.cta).toBeUndefined();

    const oral = detailView(
      makeDeadline({
        title: '깜짝 퀴즈',
        summaryTitle: undefined,
        summaryWhat: undefined,
        summaryWhere: undefined,
        ymd: '2026-12-10',
        time: '23:59',
        timeUnknown: true,
        source: '구두',
        itemKind: undefined,
        originalUrl: '',
      }),
      NOW,
    );
    expect(oral.fields).toEqual([
      { label: '언제', value: '12/10(목)', tag: { text: 'D-3', tone: 'fill' } },
    ]);
    expect(oral.provenance).toEqual({ icon: 'info', text: '수업 녹음에서 등록했어요' });
    expect(oral.cta).toBeUndefined();

    // 지난 일정은 마감 지남 딱지나 아직 안 냈어요를 붙이지 않는다
    const pastEvent = detailView(
      makeDeadline({
        title: '중간고사',
        summaryTitle: undefined,
        summaryWhat: undefined,
        summaryWhere: undefined,
        ymd: '2026-12-01',
        time: '10:00',
        source: '학과',
        itemKind: undefined,
      }),
      NOW,
    );
    expect(pastEvent.fields).toEqual([{ label: '언제', value: '12/1(화) 10:00' }]);
  });

  it('무엇을 줄은 종류와 상관없이 있으면 보이고, 끝 시각이 있으면 시각을 시작–끝으로 보인다(D-566)', () => {
    const kinds: { itemKind?: DeadlineItem['itemKind']; source: DeadlineItem['source'] }[] = [
      { itemKind: 'assignment', source: 'LMS' },
      { itemKind: 'discussion', source: 'LMS' },
      { itemKind: undefined, source: '학과' },
    ];
    for (const k of kinds) {
      const v = detailView(
        makeDeadline({ ...k, summaryWhat: '기말고사', summaryWhere: undefined }),
        NOW,
        SYNC,
      );
      expect(v.fields[0]).toEqual({ label: '무엇을', value: '기말고사' });
    }

    const withEnd = detailView(
      makeDeadline({
        summaryWhat: '기말고사',
        summaryWhere: undefined,
        source: '학과',
        itemKind: undefined,
        ymd: '2026-12-10',
        time: '16:00',
        endTime: '17:10',
      }),
      NOW,
      SYNC,
    );
    expect(withEnd.fields).toEqual([
      { label: '무엇을', value: '기말고사' },
      { label: '언제', value: '12/10(목) 16:00–17:10', tag: { text: 'D-3', tone: 'fill' } },
    ]);

    const noEnd = detailView(
      makeDeadline({
        summaryWhat: undefined,
        summaryWhere: undefined,
        source: '학과',
        itemKind: undefined,
        ymd: '2026-12-10',
        time: '16:00',
      }),
      NOW,
      SYNC,
    );
    expect(noEnd.fields).toEqual([
      { label: '언제', value: '12/10(목) 16:00', tag: { text: 'D-3', tone: 'fill' } },
    ]);
    // 시각 미정이면 끝 시각이 있어도 날짜만
    const unknown = detailView(
      makeDeadline({
        summaryWhat: undefined,
        summaryWhere: undefined,
        timeUnknown: true,
        endTime: '17:10',
      }),
      NOW,
    );
    expect(unknown.fields[0]?.value).toBe('12/10(목)');
  });

  it('범위·챙길 것 줄은 언제 줄 바로 뒤에, 값이 있을 때만 그 순서로 나온다(D-578)', () => {
    const base = {
      summaryWhat: '기말고사',
      summaryWhere: '1공학관 208호',
      source: '학과' as const,
      itemKind: undefined,
      ymd: '2026-12-10',
      time: '16:00',
      endTime: '17:10',
    };
    const when = {
      label: '언제',
      value: '12/10(목) 16:00–17:10',
      tag: { text: 'D-3', tone: 'fill' },
    };
    const scope = '30–41장 (31·34·40장 빼고)';
    const bring = '학생증. 계산기·스마트워치는 못 가져가요';

    const both = detailView(
      makeDeadline({ ...base, summaryScope: scope, summaryBring: bring }),
      NOW,
      SYNC,
    );
    expect(both.fields.map((f) => f.label)).toEqual([
      '무엇을',
      '어디에',
      '언제',
      '범위',
      '챙길 것',
    ]);
    expect(both.fields[2]).toEqual(when);
    expect(both.fields[3]).toEqual({ label: '범위', value: scope });
    expect(both.fields[4]).toEqual({ label: '챙길 것', value: bring });

    const onlyScope = detailView(makeDeadline({ ...base, summaryScope: scope }), NOW, SYNC);
    expect(onlyScope.fields.map((f) => f.label)).toEqual(['무엇을', '어디에', '언제', '범위']);

    const onlyBring = detailView(makeDeadline({ ...base, summaryBring: bring }), NOW, SYNC);
    expect(onlyBring.fields.map((f) => f.label)).toEqual(['무엇을', '어디에', '언제', '챙길 것']);

    const none = detailView(makeDeadline({ ...base }), NOW, SYNC);
    expect(none.fields.map((f) => f.label)).toEqual(['무엇을', '어디에', '언제']);

    const blank = detailView(
      makeDeadline({ ...base, summaryScope: '   ', summaryBring: '\n ' }),
      NOW,
      SYNC,
    );
    expect(blank.fields.map((f) => f.label)).toEqual(['무엇을', '어디에', '언제']);

    // 앞뒤 공백만 다듬고 다른 가공은 없다
    const trimmed = detailView(
      makeDeadline({ ...base, summaryScope: `  ${scope}  `, summaryBring: ` ${bring} ` }),
      NOW,
      SYNC,
    );
    expect(trimmed.fields[3]?.value).toBe(scope);
    expect(trimmed.fields[4]?.value).toBe(bring);
  });

  it('범위·챙길 것은 낸 과제·마감일 없는 과제·지난 안 낸 과제에서도 보이고 언제 줄은 그대로다(D-578)', () => {
    const extra = { summaryScope: '3장 전체', summaryBring: '학생증' };
    const tail = [
      { label: '범위', value: '3장 전체' },
      { label: '챙길 것', value: '학생증' },
    ];
    const cases = [
      { over: { submitted: true, submittedAt: '2026-12-07T01:00:00.000Z' } },
      { over: { undated: true } },
      { over: { ymd: '2026-12-05', time: '23:59' } },
    ];
    for (const c of cases) {
      const without = detailView(makeDeadline({ ...c.over }), NOW, SYNC);
      const withExtra = detailView(makeDeadline({ ...c.over, ...extra }), NOW, SYNC);
      const whenIdx = withExtra.fields.findIndex((f) => f.label.startsWith('언제'));
      expect(whenIdx).toBeGreaterThanOrEqual(0);
      expect(withExtra.fields[whenIdx]).toEqual(without.fields[whenIdx]);
      expect(withExtra.fields.slice(whenIdx + 1)).toEqual(tail);
      expect(without.fields.slice(whenIdx + 1)).toEqual([]);
    }
  });

  it('알림 상세에는 범위·챙길 것 줄이 생기지 않는다(D-578)', () => {
    const v = detailView(makeReminder(), NOW, SYNC);
    expect(v.fields.map((f) => f.label)).toEqual(['알려 줄 것', '언제', '만든 곳']);
  });

  it('알림 상세(한 번·반복·마감 전): 3칸·info 출처·회색 알림·루틴 버튼·신고 불가', () => {
    const once = detailView(makeReminder({ trigger: 'once' }), NOW, SYNC);
    expect(once).toEqual({
      title: '도서관 책 반납',
      kindTag: { kind: 'reminder', word: '알림' },
      fields: [
        { label: '알려 줄 것', value: '도서관 책 반납' },
        { label: '언제', value: '12/9(수) 18:00 · 한 번' },
        { label: '만든 곳', value: '대화에서 만든 알림' },
      ],
      provenance: {
        icon: 'info',
        text: '알림은 설정 › 알림·루틴에서 바꾸거나 끌 수 있어요',
      },
      cta: {
        label: '알림·루틴에서 바꾸기',
        tone: 'secondary',
        href: SETTINGS_HREF.routines,
      },
      canReport: false,
    });

    const recurring = detailView(
      makeReminder({
        title: '과제 확인',
        ymd: '2026-12-07',
        time: '09:00',
        trigger: 'recurring',
      }),
      NOW,
    );
    expect(recurring.fields[1]).toEqual({ label: '언제', value: '12/7(월) 09:00 · 반복' });

    const beforeDue = detailView(
      makeReminder({
        title: '기말고사 1시간 전',
        ymd: '2026-12-10',
        time: '15:00',
        trigger: 'event',
      }),
      NOW,
    );
    expect(beforeDue.fields[1]).toEqual({ label: '언제', value: '12/10(목) 15:00 · 마감 전' });
  });

  it('시각 미정(timeUnknown): 날짜만 보이고 당일 자정 전까지 D-day, 다음 날부터 마감 지남', () => {
    const item = makeDeadline({
      ymd: '2026-12-07',
      time: '23:59',
      timeUnknown: true,
      summaryWhat: undefined,
      summaryWhere: undefined,
    });
    const sameDay = detailView(item, new Date('2026-12-07T23:50:00+09:00'));
    expect(sameDay.fields[0]).toEqual({
      label: '언제까지',
      value: '12/7(월)',
      tag: { text: 'D-day', tone: 'dd' },
      sub: '아직 안 냈어요',
      subTone: 'urgent',
    });

    const nextDay = detailView(item, new Date('2026-12-08T00:00:00+09:00'));
    expect(nextDay.fields[0]).toEqual({
      label: '언제까지',
      value: '12/7(월)',
      tag: { text: '마감 지남', tone: 'overdue' },
      sub: '아직 안 냈어요',
      subTone: 'urgent',
    });
  });

  it('서울 자정 경계: 23:59(당일 D-day) → 00:00(UTC는 전날이어도 서울 기준 다음 날이라 마감 지남/D-day 전환)', () => {
    const dec7 = makeDeadline({
      ymd: '2026-12-07',
      time: '23:59',
      summaryWhat: undefined,
      summaryWhere: undefined,
    });
    const dec8 = makeDeadline({
      ymd: '2026-12-08',
      time: '23:59',
      summaryWhat: undefined,
      summaryWhere: undefined,
    });
    const dec10 = makeDeadline({
      ymd: '2026-12-10',
      time: '23:59',
      summaryWhat: undefined,
      summaryWhere: undefined,
    });

    const beforeMidnight = new Date('2026-12-07T23:59:00+09:00');
    expect(detailView(dec7, beforeMidnight).fields[0]?.tag).toEqual({ text: 'D-day', tone: 'dd' });
    expect(detailView(dec8, beforeMidnight).fields[0]?.tag).toEqual({ text: 'D-1', tone: 'dd' });

    // UTC로는 2026-12-07T15:00:00Z 이지만 서울 기준 2026-12-08 00:00
    const atMidnightSeoul = new Date('2026-12-07T15:00:00Z');
    expect(detailView(dec7, atMidnightSeoul).fields[0]?.tag).toEqual({
      text: '마감 지남',
      tone: 'overdue',
    });
    expect(detailView(dec8, atMidnightSeoul).fields[0]?.tag).toEqual({ text: 'D-day', tone: 'dd' });
    expect(detailView(dec10, atMidnightSeoul).fields[0]?.tag).toEqual({
      text: 'D-2',
      tone: 'fill',
    });
    expect(detailView(dec10, atMidnightSeoul).fields[0]?.subTone).toBe('muted');
  });

  it('이미 신고한 항목은 canReport가 false다', () => {
    const v = detailView(makeDeadline({ reported: 'not-target' }), NOW);
    expect(v.canReport).toBe(false);
  });
});

describe('알림 상세 id 해석과 주간 조회 보조', () => {
  it('reminder:<YYYY-MM-DD>:<routineId>를 해석한다(URL 인코딩 포함)', () => {
    expect(parseReminderId('reminder:2026-12-09:qa-wk-rem-book')).toEqual({
      ymd: '2026-12-09',
      routineId: 'qa-wk-rem-book',
    });
    expect(parseReminderId('reminder%3A2026-12-09%3Aqa-wk-rem-book')).toEqual({
      ymd: '2026-12-09',
      routineId: 'qa-wk-rem-book',
    });
    expect(parseReminderId('dl-circuit-w1')).toBeNull();
    expect(parseReminderId('reminder:bad:id')).toBeNull();
    expect(parseReminderId(undefined)).toBeNull();
  });

  it('날짜가 속한 주의 월요일을 서울 기준으로 구한다', () => {
    expect(reminderWeekStart('2026-12-07')).toBe('2026-12-07'); // 월
    expect(reminderWeekStart('2026-12-09')).toBe('2026-12-07'); // 수
    expect(reminderWeekStart('2026-12-13')).toBe('2026-12-07'); // 일
    expect(reminderWeekStart('2026-12-14')).toBe('2026-12-14'); // 다음 월
  });

  it('같은 routineId가 여러 날짜에 반복돼도 ymd와 함께 정확히 찾는다', () => {
    const r1 = makeReminder({ id: 'r:1', routineId: 'r-weekly', ymd: '2026-12-07' });
    const r2 = makeReminder({ id: 'r:2', routineId: 'r-weekly', ymd: '2026-12-09' });
    expect(findReminderByRouteId([r1, r2], { ymd: '2026-12-09', routineId: 'r-weekly' })).toBe(r2);
    expect(
      findReminderByRouteId([r1, r2], { ymd: '2026-12-10', routineId: 'r-weekly' }),
    ).toBeNull();
  });
});

describe('DETAIL_TOKENS(D-524 시안 값 표 고정)', () => {
  it('시안 치수·글자·간격 상수가 확정 값 표와 글자 그대로 같다', () => {
    expect(DETAIL_TOKENS).toEqual({
      padH: ROW_TOKENS.padH,
      topPad: 8,
      scrollPadBottom: 28,
      titleSize: 27,
      titleWeight: '700',
      titleLeading: 34,
      titleTrackingEm: -0.02,
      metaTop: 12,
      metaGap: 8,
      kindTagHeight: 28,
      kindTagPadLeft: 7,
      kindTagPadRight: 9,
      kindTagRadius: 8,
      kindTagGap: 4,
      kindTagFontSize: 14,
      kindTagFontWeight: '700',
      kindTagIconSize: 15,
      kindTagIconStroke: 2.2,
      courseSize: 15,
      courseLeading: 20,
      origTop: 12,
      origRadius: 12,
      origPadV: 10,
      origPadH: 12,
      origLabelSize: 14,
      origLabelWeight: '600',
      origLabelLeading: 18,
      origValueSize: 15,
      origValueLeading: 21,
      origValueTop: 2,
      fieldsTop: 22,
      fieldsRadius: 22,
      fieldsBorder: 1,
      fieldsPadH: 16,
      fieldPadV: 13,
      fieldGap: 12,
      fieldLabelWidth: 64,
      fieldLabelSize: 14,
      fieldLabelWeight: '600',
      fieldLabelLeading: 24,
      fieldValueSize: 17,
      fieldValueLeading: 24,
      fieldTagHeight: 24,
      fieldTagFontSize: 14,
      fieldTagFontWeight: '600',
      fieldTagPadH: 7,
      fieldTagRadius: 7,
      fieldSubSize: 15,
      fieldSubLeading: 21,
      fieldSubTop: 3,
      fieldSubStrongWeight: '600',
      quoteTop: 22,
      provenanceTop: 16,
      provenanceSize: 14,
      provenanceLeading: 20,
      provenanceIconSize: 15,
      provenanceGap: 6,
      bottomPadH: 20,
      bottomPadBottom: 30,
      bottomGradientHeight: 24,
      ctaHeight: 50,
      ctaRadius: 25,
      ctaFontSize: 17,
      ctaFontWeight: '600',
      ctaIconSize: 17,
      ctaIconGap: 6,
      reportHeight: 44,
      reportFontSize: 15,
      reportFontWeight: '500',
    });
    expect(DETAIL_TOKENS.padH).toBe(20);
    expect(KIND_COLORS.light.assignment.fg).toBe('#2B62C9');
    expect(KIND_ICON.reminder).toBe('bell');
    expect(SCHEDULE_COLORS.light.overdue).toBe('#C62828');
  });

  it('DetailScreen.tsx가 DETAIL_TOKENS·scheduleTokens·detailView·알림 못 찾음·기존 신고 시트를 모두 연결한다', () => {
    const src = read('./DetailScreen.tsx');
    expect(src).toContain('DETAIL_TOKENS');
    expect(src).toContain('KIND_COLORS[scheme]');
    expect(src).toContain('KIND_ICON[');
    expect(src).toContain('SCHEDULE_COLORS[scheme]');
    expect(src).toContain('detailView(');
    expect(src).toContain('parseReminderId(');
    expect(src).toContain('getWeekReminders(');
    expect(src).toContain('알림을 찾지 못했어요');
    expect(src).toContain('LMS 원래 제목');
    expect(src).toContain('나한테 해당 안 됨');
    expect(src).toContain('SETTINGS_HREF.routines');
    expect(src).toContain('<ScreenHeader');
    expect(src).toContain('<ConfidenceMeter');
    expect(src).toContain('<BottomSheet');
    expect(src).toContain('LinearGradient');
  });
});

import { describe, expect, it } from 'vitest';
import type { DeadlineItem, WeekReminder } from '../../data/types';
import { scheduleRow } from './scheduleRow';

// 기준 시각: 2026년 12월 7일 월요일 13:45 서울 (= 04:45Z)
const NOW = new Date('2026-12-07T04:45:00Z');

const deadline = (overrides: Partial<DeadlineItem> = {}): DeadlineItem => ({
  id: 'd-1',
  title: '원래 제목',
  ymd: '2026-12-07',
  time: '23:59',
  source: 'LMS',
  itemKind: 'assignment',
  tag: '일반',
  todo: '제출',
  why: '',
  originalUrl: 'https://lms.example.com/1',
  confidence: 1,
  ...overrides,
});

const reminder = (overrides: Partial<WeekReminder> = {}): WeekReminder => ({
  id: 'r-1:at:2026-12-07T00:00:00.000Z',
  routineId: 'r-1',
  seq: 1,
  title: '과제 확인',
  ymd: '2026-12-07',
  time: '09:00',
  at: '2026-12-07T09:00:00+09:00',
  trigger: 'recurring',
  past: true,
  ...overrides,
});

describe('scheduleRow(D-521)', () => {
  describe('제목과 보조 줄(subParts)', () => {
    it('summaryTitle이 있으면 제목으로 쓰고 원제가 다르면 세 번째 자리에 원제를 둔다', () => {
      const item = deadline({
        id: 'ppt',
        title: 'Tech AI - Capstone Group Project',
        summaryTitle: '팀 발표 PPT와 대본 올리기',
        course: '테크AI캡스톤',
        ymd: '2026-12-14',
        time: '23:59',
      });
      const row = scheduleRow(item, 'next', NOW);
      expect(row.title).toBe('팀 발표 PPT와 대본 올리기');
      expect(row.subParts).toEqual({
        kindWord: '과제',
        course: '테크AI캡스톤',
        tail: 'Tech AI - Capstone Group Project',
        tailTone: 'fg3',
      });
    });

    it('summaryTitle이 없으면 원제를 제목으로 쓰고 세 번째 자리의 원제는 뺀다', () => {
      const item = deadline({
        id: 'no-sum',
        title: '전자기학 과제 1',
        course: '전자기학',
        ymd: '2026-12-10',
        time: '23:59',
      });
      const row = scheduleRow(item, 'week', NOW);
      expect(row.title).toBe('전자기학 과제 1');
      expect(row.subParts).toEqual({
        kindWord: '과제',
        course: '전자기학',
      });
    });

    it('summaryTitle이 원제와 같으면 세 번째 자리의 원제를 되풀이하지 않는다', () => {
      const item = deadline({
        title: '전자기학 과제 1',
        summaryTitle: '전자기학 과제 1',
        course: '전자기학',
        ymd: '2026-12-10',
      });
      const row = scheduleRow(item, 'week', NOW);
      expect(row.subParts).toEqual({
        kindWord: '과제',
        course: '전자기학',
      });
    });

    it('영상은 세 번째 자리에 "영상 N분 · 출결 반영"을 둔다', () => {
      const item = deadline({
        id: 'vid-15',
        title: '15주차 강의 영상',
        summaryTitle: '15주차 강의 영상 끝까지 보기',
        course: '회로이론',
        itemKind: 'video',
        minutes: 48,
        ymd: '2026-12-11',
        time: '23:59',
      });
      const row = scheduleRow(item, 'week', NOW);
      expect(row.kind).toBe('assignment');
      expect(row.subParts).toEqual({
        kindWord: '과제',
        course: '회로이론',
        tail: '영상 48분 · 출결 반영',
        tailTone: 'fg3',
      });
    });

    it('영상에 분 정보가 없으면 "영상 · 출결 반영"으로 처리한다', () => {
      const item = deadline({
        itemKind: 'video',
        course: '회로이론',
        ymd: '2026-12-11',
      });
      const row = scheduleRow(item, 'week', NOW);
      expect(row.subParts.tail).toBe('영상 · 출결 반영');
    });

    it('알림은 trigger에 따라 "한 번"·"반복"·"마감 전"을 세 번째 자리에 둔다', () => {
      expect(scheduleRow(reminder({ trigger: 'once' }), 'today', NOW).subParts).toEqual({
        kindWord: '알림',
        tail: '한 번',
        tailTone: 'fg3',
      });
      expect(scheduleRow(reminder({ trigger: 'recurring' }), 'today', NOW).subParts).toEqual({
        kindWord: '알림',
        tail: '반복',
        tailTone: 'fg3',
      });
      expect(scheduleRow(reminder({ trigger: 'event' }), 'today', NOW).subParts).toEqual({
        kindWord: '알림',
        tail: '마감 전',
        tailTone: 'fg3',
      });
    });

    it('일정은 summaryWhere가 있으면 그것을 세 번째 자리에 두고, 없으면 다른 원제를 쓴다', () => {
      const withWhere = deadline({
        id: 'exam',
        source: '학과',
        itemKind: undefined,
        course: '과목A',
        title: '과목A 기말고사 공지',
        summaryTitle: '과목A 기말고사',
        summaryWhere: '제1공학관 301호',
        ymd: '2026-12-10',
        time: '16:00',
      });
      expect(scheduleRow(withWhere, 'week', NOW).subParts).toEqual({
        kindWord: '일정',
        course: '과목A',
        tail: '제1공학관 301호',
        tailTone: 'fg3',
      });

      const withoutWhere = deadline({
        id: 'notice',
        source: '학사',
        itemKind: undefined,
        title: '2026-2학기 수강정정 안내',
        summaryTitle: '수강정정 마감',
        ymd: '2026-12-10',
        time: '17:00',
      });
      expect(scheduleRow(withoutWhere, 'week', NOW).subParts).toEqual({
        kindWord: '일정',
        tail: '2026-2학기 수강정정 안내',
        tailTone: 'fg3',
      });
    });

    it('변경·확인 필요·선택 표시가 있으면 보조 줄 맨 끝에 붙이고 기존 색 토큰을 쓴다', () => {
      const changed = deadline({
        source: '학과',
        itemKind: undefined,
        course: '일반물리학및실험2',
        title: '1주차 실험',
        tag: '변경',
        ymd: '2026-12-10',
        time: '10:30',
      });
      expect(scheduleRow(changed, 'week', NOW).subParts).toEqual({
        kindWord: '일정',
        course: '일반물리학및실험2',
        tail: '변경',
        tailTone: 'chgFg',
      });

      const check = deadline({
        source: '공과대학',
        itemKind: undefined,
        title: '교내장학 신청 공지',
        summaryTitle: '교내장학 신청',
        tag: '확인 필요',
        ymd: '2026-12-10',
        time: '17:00',
      });
      expect(scheduleRow(check, 'week', NOW).subParts).toEqual({
        kindWord: '일정',
        tail: '교내장학 신청 공지 · 확인 필요',
        tailTone: 'chkFg',
      });

      const optional = deadline({
        source: '학생회',
        itemKind: undefined,
        title: '학생회 간식 행사',
        tag: '선택',
        ymd: '2026-12-10',
        time: '12:00',
      });
      expect(scheduleRow(optional, 'week', NOW).subParts).toEqual({
        kindWord: '일정',
        tail: '알림 없음(브리핑에만)',
        tailTone: 'fg3',
      });
    });
  });

  describe('오른쪽 열과 상태(가~사)', () => {
    it('(가·다) 오늘 아직 안 지난 행: 과제·토론은 urgent 마감, 일정은 normal 시작, 알림은 normal 알림', () => {
      const disc = scheduleRow(
        deadline({
          id: 'disc-today',
          itemKind: 'discussion',
          title: '오피오이드 위기 토론 글 올리기',
          ymd: '2026-12-07',
          time: '23:59',
        }),
        'today',
        NOW,
      );
      expect(disc.right).toEqual({ l1: '23:59', l2: '마감', tone: 'urgent' });
      expect(disc.past).toBe(false);
      expect(disc.done).toBe(false);

      const ev = scheduleRow(
        deadline({
          id: 'ev-today',
          source: '학과',
          itemKind: undefined,
          ymd: '2026-12-07',
          time: '16:00',
        }),
        'today',
        NOW,
      );
      expect(ev.right).toEqual({ l1: '16:00', l2: '시작', tone: 'normal' });
      expect(ev.past).toBe(false);

      const rem = scheduleRow(
        reminder({
          ymd: '2026-12-07',
          time: '18:00',
          at: '2026-12-07T18:00:00+09:00',
          past: false,
        }),
        'today',
        NOW,
      );
      expect(rem.right).toEqual({ l1: '18:00', l2: '알림', tone: 'normal' });
      expect(rem.past).toBe(false);
    });

    it('(가) 오늘 이미 지난 시각: 알림은 "알림 지남", 나머지는 "지났어요"로 흐리게(past=true, muted)', () => {
      const remPast = scheduleRow(
        reminder({
          ymd: '2026-12-07',
          time: '09:00',
          at: '2026-12-07T09:00:00+09:00',
          past: true,
        }),
        'today',
        NOW,
      );
      expect(remPast.right).toEqual({ l1: '09:00', l2: '알림 지남', tone: 'muted' });
      expect(remPast.past).toBe(true);
      expect(remPast.done).toBe(false);

      const duePast = scheduleRow(
        deadline({
          id: 'today-past',
          itemKind: 'assignment',
          ymd: '2026-12-07',
          time: '11:00',
        }),
        'today',
        NOW,
      );
      expect(duePast.right).toEqual({ l1: '11:00', l2: '지났어요', tone: 'muted' });
      expect(duePast.past).toBe(true);
      expect(duePast.done).toBe(false);
    });

    it('(나·다) 내일 행: 윗줄 "내일", 과제·토론만 urgent, 일정·알림은 normal', () => {
      const tmrwAssign = scheduleRow(
        deadline({ ymd: '2026-12-08', time: '23:59', itemKind: 'assignment' }),
        'week',
        NOW,
      );
      expect(tmrwAssign.right).toEqual({ l1: '내일', l2: '23:59 마감', tone: 'urgent' });

      const tmrwEvent = scheduleRow(
        deadline({ source: '학과', itemKind: undefined, ymd: '2026-12-08', time: '14:00' }),
        'week',
        NOW,
      );
      expect(tmrwEvent.right).toEqual({ l1: '내일', l2: '14:00 시작', tone: 'normal' });

      const tmrwRem = scheduleRow(
        reminder({
          ymd: '2026-12-08',
          time: '09:00',
          at: '2026-12-08T09:00:00+09:00',
          past: false,
        }),
        'week',
        NOW,
      );
      expect(tmrwRem.right).toEqual({ l1: '내일', l2: '09:00 알림', tone: 'normal' });
    });

    it('(나) 모레 이후 행: "요일 월/일" + 시각·뜻, 시각 미정(timeUnknown)은 시각을 뺀다', () => {
      const ev = scheduleRow(
        deadline({ source: '학과', itemKind: undefined, ymd: '2026-12-10', time: '16:00' }),
        'week',
        NOW,
      );
      expect(ev.right).toEqual({ l1: '목 12/10', l2: '16:00 시작', tone: 'normal' });

      const rem = scheduleRow(
        reminder({
          trigger: 'once',
          ymd: '2026-12-09',
          time: '18:00',
          at: '2026-12-09T18:00:00+09:00',
          past: false,
        }),
        'week',
        NOW,
      );
      expect(rem.right).toEqual({ l1: '수 12/9', l2: '18:00 알림', tone: 'normal' });

      const unknown = scheduleRow(
        deadline({ ymd: '2026-12-11', time: '23:59', timeUnknown: true }),
        'week',
        NOW,
      );
      expect(unknown.right).toEqual({ l1: '금 12/11', l2: '마감', tone: 'normal' });

      const unknownToday = scheduleRow(
        deadline({ ymd: '2026-12-07', time: '23:59', timeUnknown: true }),
        'today',
        NOW,
      );
      expect(unknownToday.right).toEqual({ l1: '오늘', l2: '마감', tone: 'urgent' });
    });

    it('(라) 안 낸 지난 마감 행: 날짜 + 딱지 "마감 지남", overdue 톤, 흐리지 않음', () => {
      const overdue = scheduleRow(
        deadline({
          id: 'hw3',
          summaryTitle: '과제 3 풀이 올리기',
          ymd: '2026-11-13',
          time: '23:59',
        }),
        'overdue',
        NOW,
      );
      expect(overdue.right).toEqual({ l1: '금 11/13', tag: '마감 지남', tone: 'overdue' });
      expect(overdue.past).toBe(false);
      expect(overdue.done).toBe(false);
    });

    it('(마) 낸 과제 행: 날짜(오늘이면 시각) + "냈어요", done=true, past=false', () => {
      const doneEnded = scheduleRow(
        deadline({
          id: 'lab14',
          summaryTitle: '14주 실습 코드 올리기',
          ymd: '2026-12-04',
          time: '23:59',
          submitted: true,
        }),
        'ended',
        NOW,
      );
      expect(doneEnded.right).toEqual({ l1: '금 12/4', l2: '냈어요', tone: 'done' });
      expect(doneEnded.done).toBe(true);
      expect(doneEnded.past).toBe(false);

      const doneToday = scheduleRow(
        deadline({
          id: 'done-today',
          ymd: '2026-12-07',
          time: '23:59',
          submitted: true,
        }),
        'today',
        NOW,
      );
      expect(doneToday.right).toEqual({ l1: '23:59', l2: '냈어요', tone: 'done' });
      expect(doneToday.done).toBe(true);
      expect(doneToday.past).toBe(false);
    });

    it('(바) 마감일 없음 행: 윗줄 "날짜 없음"만, muted 톤, 흐리지 않음', () => {
      const undated = scheduleRow(
        deadline({ id: 'u1', ymd: '', time: '', undated: true }),
        'undated',
        NOW,
      );
      expect(undated.right).toEqual({ l1: '날짜 없음', tone: 'muted' });
      expect(undated.past).toBe(false);
      expect(undated.done).toBe(false);
    });

    it('(사) 끝난 것 행(미제출 지난 일정·지난 알림): 날짜 + "지났어요"/"알림 지남", past=true', () => {
      const endedRem = scheduleRow(
        reminder({
          ymd: '2026-12-06',
          time: '18:00',
          at: '2026-12-06T18:00:00+09:00',
          past: true,
        }),
        'ended',
        NOW,
      );
      expect(endedRem.right).toEqual({ l1: '일 12/6', l2: '알림 지남', tone: 'muted' });
      expect(endedRem.past).toBe(true);
      expect(endedRem.done).toBe(false);

      const endedEv = scheduleRow(
        deadline({
          source: '학과',
          itemKind: undefined,
          ymd: '2026-12-06',
          time: '14:00',
        }),
        'ended',
        NOW,
      );
      expect(endedEv.right).toEqual({ l1: '일 12/6', l2: '지났어요', tone: 'muted' });
      expect(endedEv.past).toBe(true);
    });

    it('달력에서 고른 날(ctx="day"): 과거·오늘·미래 규칙을 날짜에 따라 적용한다', () => {
      const pastOverdue = scheduleRow(deadline({ ymd: '2026-11-13', time: '23:59' }), 'day', NOW);
      expect(pastOverdue.right).toEqual({ l1: '금 11/13', tag: '마감 지남', tone: 'overdue' });

      const todayItem = scheduleRow(deadline({ ymd: '2026-12-07', time: '23:59' }), 'day', NOW);
      expect(todayItem.right).toEqual({ l1: '23:59', l2: '마감', tone: 'urgent' });

      const futureItem = scheduleRow(deadline({ ymd: '2026-12-14', time: '23:59' }), 'day', NOW);
      expect(futureItem.right).toEqual({ l1: '월 12/14', l2: '23:59 마감', tone: 'normal' });
    });
  });

  describe('소리 글(a11yLabel)', () => {
    it('종류·제목·원제(다를 때만)·날짜·시각·뜻을 시안 형식대로 만든다', () => {
      const item = deadline({
        title: 'Tech AI - Capstone Group Project',
        summaryTitle: '팀 발표 PPT와 대본 올리기',
        ymd: '2026-12-14',
        time: '23:59',
      });
      expect(scheduleRow(item, 'next', NOW).a11yLabel).toBe(
        '과제, 팀 발표 PPT와 대본 올리기, 원래 제목 Tech AI - Capstone Group Project, 12월 14일 월요일 23시 59분 마감',
      );
    });

    it('정리 제목이 없고 시각 미정이면 원제 중복과 시각을 뺀다', () => {
      const item = deadline({
        title: '구두 과제',
        ymd: '2026-12-08',
        time: '23:59',
        timeUnknown: true,
      });
      expect(scheduleRow(item, 'week', NOW).a11yLabel).toBe(
        '과제, 구두 과제, 12월 8일 화요일 마감',
      );
    });

    it('상태(냈어요·마감 지남·알림 지남)와 정각 시각을 데이터 값에서만 만든다', () => {
      const overdue = scheduleRow(
        deadline({
          title: 'HW3',
          summaryTitle: '과제 3 풀이 올리기',
          ymd: '2026-11-13',
          time: '23:59',
        }),
        'overdue',
        NOW,
      );
      expect(overdue.a11yLabel).toBe(
        '과제, 과제 3 풀이 올리기, 원래 제목 HW3, 11월 13일 금요일 23시 59분 마감, 마감 지남',
      );

      const done = scheduleRow(
        deadline({
          title: '14주 실습 코드 올리기',
          ymd: '2026-12-04',
          time: '23:59',
          submitted: true,
        }),
        'ended',
        NOW,
      );
      expect(done.a11yLabel).toBe(
        '과제, 14주 실습 코드 올리기, 12월 4일 금요일 23시 59분 마감, 냈어요',
      );

      const rem = scheduleRow(
        reminder({
          title: '과제 확인',
          ymd: '2026-12-07',
          time: '09:00',
          at: '2026-12-07T09:00:00+09:00',
        }),
        'today',
        NOW,
      );
      expect(rem.a11yLabel).toBe('알림, 과제 확인, 12월 7일 월요일 9시 알림, 알림 지남');
    });

    it('마감일 없음 행은 "날짜 없음"을 읽는다', () => {
      const undated = scheduleRow(
        deadline({ title: '보너스 과제', ymd: '', time: '', undated: true }),
        'undated',
        NOW,
      );
      expect(undated.a11yLabel).toBe('과제, 보너스 과제, 날짜 없음');
    });
  });

  describe('자정 경계(서울 날짜 vs UTC 날짜)', () => {
    it('서울 12/7 23:59(UTC 12/7 14:59)에는 12/7 23:59가 아직 안 지났고, 1분 뒤(서울 12/8 00:00, UTC 12/7 15:00)에는 지난다', () => {
      const item = deadline({ ymd: '2026-12-07', time: '23:59' });
      const seoul2359 = new Date('2026-12-07T14:59:00Z');
      const seoul0000 = new Date('2026-12-07T15:00:00Z');

      const before = scheduleRow(item, 'today', seoul2359);
      expect(before.past).toBe(false);
      expect(before.right).toEqual({ l1: '23:59', l2: '마감', tone: 'urgent' });

      const after = scheduleRow(item, 'today', seoul0000);
      expect(after.past).toBe(true);
      expect(after.right).toEqual({ l1: '23:59', l2: '지났어요', tone: 'muted' });
    });
  });
});

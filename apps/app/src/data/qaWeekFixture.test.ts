import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { seoulYmd } from '../../../../packages/shared/src/date/seoul';
import { buildSchedule } from '../features/week/scheduleModel';
import {
  QA_WEEK_NOW,
  QA_WEEK_PROFILE,
  createQaWeekProvider,
  readQaWeekFixture,
} from './qaWeekFixture';
import { syncLabel, syncTime } from './syncLabel';

const args = (m: Record<string, unknown>) => (k: string) => m[k];

describe('qaWeekFixture(D-522)', () => {
  it('-qaWeekFixture proto|empty|noSummary 세 값만 읽고 나머지는 null', () => {
    expect(readQaWeekFixture(args({ qaWeekFixture: 'proto' }))).toBe('proto');
    expect(readQaWeekFixture(args({ qaWeekFixture: 'empty' }))).toBe('empty');
    expect(readQaWeekFixture(args({ qaWeekFixture: 'noSummary' }))).toBe('noSummary');
    expect(readQaWeekFixture(args({ qaWeekFixture: 'other' }))).toBeNull();
    expect(readQaWeekFixture(args({ qaWeekFixture: '' }))).toBeNull();
    expect(readQaWeekFixture(args({ qaWeekFixture: 1 }))).toBeNull();
    expect(readQaWeekFixture(args({}))).toBeNull();
  });

  it('기준 시각은 2026-12-07 13:45 서울(월요일)이고 프로필에 개인 값이 없다', async () => {
    expect(QA_WEEK_NOW.toISOString()).toBe('2026-12-07T04:45:00.000Z');
    expect(seoulYmd(QA_WEEK_NOW)).toBe('2026-12-07');
    expect(QA_WEEK_PROFILE).toEqual({ name: '', department: null, grade: null });

    for (const mode of ['proto', 'empty', 'noSummary'] as const) {
      const p = createQaWeekProvider(mode);
      expect(p.now().getTime()).toBe(QA_WEEK_NOW.getTime());
      expect(await p.getProfile()).toEqual(QA_WEEK_PROFILE);
    }
  });

  it('proto 데이터가 새 일정 조회 4종으로 시안과 같은 개수·내용을 돌려준다', async () => {
    const p = createQaWeekProvider('proto');

    // 지난 미제출 1
    const overdue = await p.getOverdue();
    expect(overdue.total).toBe(1);
    expect(overdue.items).toHaveLength(1);
    expect(overdue.items[0]).toMatchObject({
      title: '과제3',
      course: '과목D',
      summaryTitle: '과제 3 풀이 올리기',
      summaryWhat: '과제 3 풀이를 파일로 올려요',
      summaryWhere: 'LMS 과제 칸 ‘과제3’',
      ymd: '2026-11-13',
      time: '23:59',
      source: 'LMS',
      itemKind: 'assignment',
    });

    // 마감일 없음 1
    const undated = await p.getUndated();
    expect(undated).toHaveLength(1);
    expect(undated[0]).toMatchObject({
      title: '15주 실습과제',
      course: '과목C',
      summaryTitle: '15주 실습 코드 올리기',
      undated: true,
      ymd: '',
      time: '',
      itemKind: 'assignment',
    });

    // 범위 일정(11/30~12/20): 낸 과제 1 포함 총 6건
    const items = await p.getSchedule('2026-11-30', '2026-12-20');
    expect(items).toHaveLength(6);
    const submitted = items.filter((d) => d.submitted === true);
    expect(submitted).toHaveLength(1);
    expect(submitted[0]).toMatchObject({
      title: '14주 실습과제',
      course: '과목C',
      summaryTitle: '14주 실습 코드 올리기',
      ymd: '2026-12-04',
      time: '23:59',
      submitted: true,
      submittedAt: '2026-12-04T14:37:00+09:00',
    });

    expect(items[1]).toMatchObject({
      title: "America's opioid crisis: how prescription drugs sparked a national trauma",
      course: 'Technology and AI: Utopia or Dystopia?',
      summaryTitle: '오피오이드 위기 토론 글 올리기',
      summaryWhat: '주제 글을 읽고 토론 게시판에 내 의견 글을 올려요',
      summaryWhere: 'LMS 토론 게시판',
      ymd: '2026-12-07',
      time: '23:59',
      itemKind: 'discussion',
    });
    expect(items[2]).toMatchObject({
      title: '과목A 기말고사',
      course: '과목A',
      summaryTitle: '과목A 기말고사',
      summaryWhere: '1공학관 208호 · 305호 (이름순으로 나뉨)',
      source: '학과',
      ymd: '2026-12-10',
      time: '16:00',
    });
    expect(items[2]?.itemKind).toBeUndefined();
    expect(items[3]).toMatchObject({
      title: '회로이론 15주차 강의 영상',
      course: '회로이론',
      summaryTitle: '15주차 강의 영상 끝까지 보기',
      itemKind: 'video',
      minutes: 52,
      ymd: '2026-12-11',
      time: '23:59',
    });
    expect(items[4]).toMatchObject({
      title: 'Tech AI - Capstone Group Project',
      course: 'Technology and AI: Utopia or Dystopia?',
      summaryTitle: '팀 발표 PPT와 대본 올리기',
      summaryWhat: '팀 발표 PPT와 발표 대본을 함께 올려요',
      summaryWhere: 'LMS 과제 칸 ‘Capstone Group Project’',
      quote: 'Submit: PPT and script to LMS',
      ymd: '2026-12-14',
      time: '23:59',
      itemKind: 'assignment',
    });
    expect(items[5]).toMatchObject({
      title: 'Final Project Report',
      course: '과목C',
      summaryTitle: '기말 프로젝트 보고서 올리기',
      ymd: '2026-12-17',
      time: '23:59',
      itemKind: 'assignment',
    });

    // 알림 회차(11/30~12/20): 매주 월 09:00 3회 + 12/9 18:00 1회 = 4회
    const reminders = await p.getScheduleReminders('2026-11-30', '2026-12-20');
    expect(reminders.map((r) => [r.title, r.ymd, r.time, r.trigger, r.past])).toEqual([
      ['과제 확인', '2026-11-30', '09:00', 'recurring', true],
      ['과제 확인', '2026-12-07', '09:00', 'recurring', true],
      ['도서관 책 반납', '2026-12-09', '18:00', 'once', false],
      ['과제 확인', '2026-12-14', '09:00', 'recurring', false],
    ]);

    // 매주 월요일 반복은 2026-11-02부터 시작한다(그 앞 주에는 없음)
    const startRange = await p.getScheduleReminders('2026-10-26', '2026-11-08');
    expect(startRange.map((r) => [r.title, r.ymd, r.time])).toEqual([
      ['과제 확인', '2026-11-02', '09:00'],
    ]);

    // 마지막 동기화 시각 오늘 09:25
    const lastSync = await p.getLastSync();
    expect(syncTime(lastSync, p.now())).toBe('오늘 09:25');
    expect(syncLabel(lastSync, p.now())).toBe('오늘 09:25 확인');

    // buildSchedule과 연결했을 때 시안과 같은 묶음 수로 나온다
    const model = buildSchedule({ overdue, items, undated, reminders, now: p.now() });
    expect(model.sections.map((s) => [s.key, s.rows.length])).toEqual([
      ['overdue', 1],
      ['today', 2],
      ['week', 3],
      ['next', 3],
      ['undated', 1],
    ]);
    expect(model.ended.count).toBe(2);
    expect(model.summary).toEqual({ left: 3, dueToday: 1 });
    expect(model.empty.show).toBe(false);
  });

  it('empty 데이터는 항목·미제출·마감일 없음·알림·동기화 기록이 모두 비어 있다', async () => {
    const p = createQaWeekProvider('empty');
    const [overdue, items, undated, reminders, lastSync] = await Promise.all([
      p.getOverdue(),
      p.getSchedule('2026-11-01', '2026-12-31'),
      p.getUndated(),
      p.getScheduleReminders('2026-11-01', '2026-12-31'),
      p.getLastSync(),
    ]);
    expect(overdue).toEqual({ items: [], total: 0 });
    expect(items).toEqual([]);
    expect(undated).toEqual([]);
    expect(reminders).toEqual([]);
    expect(lastSync).toBeNull();

    const model = buildSchedule({ overdue, items, undated, reminders, now: p.now() });
    expect(model.sections).toEqual([]);
    expect(model.ended.count).toBe(0);
    expect(model.empty.show).toBe(true);
  });

  it('noSummary 데이터는 proto와 같은 항목 수·알림이지만 정리 제목·무엇·어디가 모두 없다', async () => {
    const proto = createQaWeekProvider('proto');
    const noSummary = createQaWeekProvider('noSummary');

    const [pOverdue, pUndated, pAll, pRem] = await Promise.all([
      proto.getOverdue(),
      proto.getUndated(),
      proto.getSchedule('2026-11-01', '2026-12-31'),
      proto.getScheduleReminders('2026-11-30', '2026-12-20'),
    ]);
    const [nOverdue, nUndated, nAll, nRem] = await Promise.all([
      noSummary.getOverdue(),
      noSummary.getUndated(),
      noSummary.getSchedule('2026-11-01', '2026-12-31'),
      noSummary.getScheduleReminders('2026-11-30', '2026-12-20'),
    ]);

    expect(nOverdue.total).toBe(pOverdue.total);
    expect(nUndated).toHaveLength(pUndated.length);
    expect(nAll.map((d) => d.id)).toEqual(pAll.map((d) => d.id));
    expect(nRem).toEqual(pRem);

    for (const item of [...nOverdue.items, ...nUndated, ...nAll]) {
      expect('summaryTitle' in item).toBe(false);
      expect('summaryWhat' in item).toBe(false);
      expect('summaryWhere' in item).toBe(false);
    }

    // 원제·인용문·영상 길이·제출 시각은 그대로 남는다
    const capstone = nAll.find((d) => d.title === 'Tech AI - Capstone Group Project');
    expect(capstone?.quote).toBe('Submit: PPT and script to LMS');
    const video = nAll.find((d) => d.itemKind === 'video');
    expect(video?.minutes).toBe(52);
    const done = nAll.find((d) => d.submitted === true);
    expect(done?.submittedAt).toBe('2026-12-04T14:37:00+09:00');
  });

  it('일반 번들에서 빠지도록 _layout은 EXPO_PUBLIC_QA 정적 분기로만 require하고 data/index는 내보내지 않는다', () => {
    const layout = readFileSync(join(__dirname, '../app/_layout.tsx'), 'utf8');
    const dataIndex = readFileSync(join(__dirname, './index.ts'), 'utf8');

    expect(layout).toMatch(
      /process\.env\.EXPO_PUBLIC_QA === '1'\s*\?\s*\(require\(['"]\.\.\/data\/qaWeekFixture['"]\)/,
    );
    expect(layout).not.toMatch(/import\s+[^;]*qaWeekFixture/);
    expect(dataIndex).not.toContain('qaWeekFixture');
  });
});

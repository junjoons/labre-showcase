import { describe, expect, it } from 'vitest';
import { MOCK_REGISTER_MS, MockProvider } from './MockProvider';
import { MOCK_DONE_ID, MOCK_PROGRESS_ID } from './mockLecture';

const clock = { now: () => new Date('2026-03-04T11:12:00+09:00') };

describe('MockProvider', () => {
  it('3/2 주 샘플로 동작한다', async () => {
    const p = new MockProvider(clock);
    expect((await p.getProfile()).name).toBe('김한양');
    const week = await p.getWeek();
    expect(week.start).toBe('2026-03-02');
    expect(week.deadlines.map((d) => d.id)).toEqual([
      'dl-circuit-w1',
      'dl-course-change',
      'dl-em-hw1',
    ]);
    expect(week.needsCheck).toEqual([]);
    expect((await p.getWeek('2026-03-09')).needsCheck).toHaveLength(1);
  });

  it('D-252: 오늘 사용량은 고정값, 데이터로 바꾸거나 모름(null)으로 둘 수 있다', async () => {
    expect(await new MockProvider(clock).getUsageToday()).toEqual({
      aiUsd: 0.42,
      sttSeconds: 38 * 60,
      notesUsd: 0.3,
      webTasks: 2,
    });
    expect(await new MockProvider(clock, undefined, { usage: null }).getUsageToday()).toBeNull();
  });

  it('D-250: 학과·학년 저장은 프로필에 남는다', async () => {
    const p = new MockProvider(clock, { name: '', department: null, grade: null });
    await p.saveProfile({ department: '전자공학부', grade: 3 });
    expect(await p.getProfile()).toMatchObject({ department: '전자공학부', grade: 3 });
    await p.saveProfile({ grade: 4 });
    expect(await p.getProfile()).toMatchObject({ department: '전자공학부', grade: 4 });
  });

  it('해당 안 됨 신고는 목록에서 빼고 되돌리면 복구한다', async () => {
    const p = new MockProvider(clock);
    await p.reportNotApplicable('dl-circuit-w1', 'not-target');
    expect((await p.getWeek()).deadlines.map((d) => d.id)).not.toContain('dl-circuit-w1');
    expect((await p.getDeadline('dl-circuit-w1'))?.reported).toBe('not-target');
    await p.undoReport('dl-circuit-w1');
    expect((await p.getWeek()).deadlines.map((d) => d.id)).toContain('dl-circuit-w1');
    expect((await p.getDeadline('dl-circuit-w1'))?.reported).toBeUndefined();
  });

  it('수업 정리 샘플: 정리가 끝난 녹음은 항목 다섯, 받아쓰는 중 녹음은 항목 없음', async () => {
    const p = new MockProvider(clock);
    const [done, going] = await p.getRecordings({ ids: [MOCK_DONE_ID, MOCK_PROGRESS_ID] });
    expect(done).toMatchObject({ status: 'ready', courseName: '회로이론' });
    expect(going).toMatchObject({ status: 'transcribing', progress: 42 });
    const items = await p.getLectureItems(MOCK_DONE_ID);
    expect(items).toHaveLength(5);
    expect(items.some((i) => i.dateCandidates.length === 2)).toBe(true);
    expect(items.some((i) => i.lmsPreviousYmd)).toBe(true);
    expect(items.some((i) => i.status === 'registered')).toBe(true);
    expect(await p.getLectureNotes(MOCK_DONE_ID)).not.toBeNull();
    expect(await p.getLectureItems(MOCK_PROGRESS_ID)).toEqual([]);
    expect(await p.getLectureNotes(MOCK_PROGRESS_ID)).toBeNull();
  });

  describe('수업 항목 결정(서버 lecture_item_decide와 같은 규칙)', () => {
    const id = (k: string) => `${MOCK_DONE_ID}:${k}`;
    const get = async (p: MockProvider, k: string) =>
      (await p.getLectureItems(MOCK_DONE_ID)).find((i) => i.id === id(k))!;

    it('등록하면 승인되고 잠시 뒤 등록되며, 등록 전에는 되돌릴 수 있다', async () => {
      let t = 0;
      const p = new MockProvider(clock, undefined, { wall: () => t });
      await p.decideLectureItem(id('quiz-moved'), 'approve');
      expect(await get(p, 'quiz-moved')).toMatchObject({
        status: 'approved',
        chosenDate: '2026-03-25',
      });
      await p.decideLectureItem(id('quiz-moved'), 'undo');
      expect(await get(p, 'quiz-moved')).toMatchObject({ status: 'pending', chosenDate: null });
      await p.decideLectureItem(id('quiz-moved'), 'approve');
      t = MOCK_REGISTER_MS;
      expect(await get(p, 'quiz-moved')).toMatchObject({ status: 'registered', reminderSeq: 1 });
      await expect(p.decideLectureItem(id('quiz-moved'), 'undo')).rejects.toThrow();
    });
    it('무시하고 되돌린다', async () => {
      const p = new MockProvider(clock);
      await p.decideLectureItem(id('hw-unsure'), 'ignore');
      expect((await get(p, 'hw-unsure')).status).toBe('ignored');
      await p.decideLectureItem(id('hw-unsure'), 'undo');
      expect((await get(p, 'hw-unsure')).status).toBe('pending');
    });
    it('후보가 둘이면 날짜를 골라야 하고 후보 밖 날짜는 거부한다', async () => {
      const p = new MockProvider(clock);
      await expect(p.decideLectureItem(id('quiz-two-dates'), 'approve')).rejects.toThrow();
      await expect(
        p.decideLectureItem(id('quiz-two-dates'), 'approve', '2026-03-10'),
      ).rejects.toThrow();
      await p.decideLectureItem(id('quiz-two-dates'), 'approve', '2026-03-16');
      expect(await get(p, 'quiz-two-dates')).toMatchObject({
        status: 'approved',
        chosenDate: '2026-03-16',
      });
    });
    it('이미 등록된 항목은 다시 정할 수 없고 없는 항목은 거부한다', async () => {
      const p = new MockProvider(clock);
      await expect(p.decideLectureItem(id('exam-registered'), 'ignore')).rejects.toThrow();
      await expect(p.decideLectureItem('nope', 'approve')).rejects.toThrow();
    });
  });

  it('없는 id는 거부한다', async () => {
    const p = new MockProvider(clock);
    await expect(p.reportNotApplicable('nope', 'other')).rejects.toThrow();
  });

  it('AI 동의는 메모리에 남고 null이면 철회된다', async () => {
    const p = new MockProvider(clock);
    expect(await p.getAiConsent()).toBeNull();
    const c = await p.setAiConsent('v0-draft');
    expect(c).toEqual({ version: 'v0-draft', consentedAt: clock.now().toISOString() });
    expect(await p.getAiConsent()).toEqual(c);
    expect(await p.setAiConsent(null)).toBeNull();
    expect(await p.getAiConsent()).toBeNull();
  });

  it('마지막 동기화 시각은 목 데이터의 값이다(데이터 기준일 06:00 서울)', async () => {
    const p = new MockProvider(clock);
    expect(await p.getLastSync()).toBe('2026-03-03T21:00:00Z');
  });

  describe('기억(D-58)', () => {
    const mem = (seq: number) => ({
      seq,
      kind: 'rule' as const,
      body: `기억 ${seq}`,
      scope: 'global',
      source: 'explicit',
      createdAt: '2026-11-09T01:00:00Z',
    });
    const withMemories = () =>
      new MockProvider(clock, undefined, {
        memories: {
          items: [mem(1), mem(2)],
          settings: { deadlineLine: '{title}', replyTone: 'haeyo' },
        },
      });

    it('기본은 비어 있고 설정은 기본값', async () => {
      const o = await new MockProvider(clock).getMemories();
      expect(o.items).toEqual([]);
      expect(o.settings).toEqual({ deadlineLine: null, replyTone: 'haeyo' });
    });
    it('하나 지우고 되돌리면 돌아온다', async () => {
      const p = withMemories();
      await p.deleteMemory(1);
      expect((await p.getMemories()).items.map((m) => m.seq)).toEqual([2]);
      await p.restoreMemory(1);
      expect((await p.getMemories()).items.map((m) => m.seq).sort()).toEqual([1, 2]);
    });
    it('없는 기억 지우기와 지우지 않은 기억 되돌리기는 던진다', async () => {
      const p = withMemories();
      await expect(p.deleteMemory(9)).rejects.toThrow();
      await expect(p.restoreMemory(1)).rejects.toThrow();
    });
    it('24시간이 지나면 되돌릴 수 없다', async () => {
      let now = new Date('2026-11-09T10:00:00Z');
      const p = new MockProvider({ now: () => now }, undefined, {
        memories: { items: [mem(1)], settings: { deadlineLine: null, replyTone: 'haeyo' } },
      });
      await p.deleteMemory(1);
      now = new Date('2026-11-10T10:00:01Z');
      await expect(p.restoreMemory(1)).rejects.toThrow();
    });
    it('전부 지우면 빈 상태', async () => {
      const p = withMemories();
      await p.deleteAllMemories();
      expect((await p.getMemories()).items).toEqual([]);
    });
  });

  describe('루틴(D-60)', () => {
    const routine = (seq: number, status: 'active' | 'paused' = 'active') => ({
      seq,
      title: `알림 ${seq}`,
      trigger_type: 'once' as const,
      run_at: '2026-11-10T06:00:00Z',
      rrule: null,
      dtstart_local: null,
      event_offset: null,
      event_filter: null,
      action: { type: 'notify' as const, content: 'custom' as const, text: `알림 ${seq}` },
      status,
      nextRunAt: '2026-11-10T06:00:00Z',
    });
    const withRoutines = (n = 2) =>
      new MockProvider(clock, undefined, {
        routines: Array.from({ length: n }, (_, i) => routine(i + 1)),
      });

    it('기본은 비어 있다', async () => {
      expect(await new MockProvider(clock).getRoutines()).toEqual([]);
    });
    it('끄고 켜면 상태만 바뀐다', async () => {
      const p = withRoutines();
      await p.setRoutineStatus(1, 'paused');
      expect((await p.getRoutines()).map((r) => r.status)).toEqual(['paused', 'active']);
      await p.setRoutineStatus(1, 'active');
      expect((await p.getRoutines()).map((r) => r.status)).toEqual(['active', 'active']);
    });
    it('지우면 목록에서 빠지고 되돌리면 돌아온다', async () => {
      const p = withRoutines();
      await p.setRoutineStatus(1, 'cancelled');
      expect((await p.getRoutines()).map((r) => r.seq)).toEqual([2]);
      await p.setRoutineStatus(1, 'active');
      expect((await p.getRoutines()).map((r) => r.seq).sort()).toEqual([1, 2]);
    });
    it('없는 번호는 던진다', async () => {
      const p = withRoutines();
      await expect(p.setRoutineStatus(9, 'paused')).rejects.toThrow();
      await expect(p.setRoutineStatus(9, 'cancelled')).rejects.toThrow();
    });
    it('24시간이 지난 취소는 되돌릴 수 없다', async () => {
      let now = new Date('2026-11-09T10:00:00Z');
      const p = new MockProvider({ now: () => now }, undefined, { routines: [routine(1)] });
      await p.setRoutineStatus(1, 'cancelled');
      now = new Date('2026-11-10T10:00:01Z');
      await expect(p.setRoutineStatus(1, 'active')).rejects.toThrow();
    });
    it('켜짐이 10개면 하나 더 켤 수 없다', async () => {
      const items = Array.from({ length: 10 }, (_, i) => routine(i + 1));
      const p = new MockProvider(clock, undefined, { routines: [...items, routine(11, 'paused')] });
      await expect(p.setRoutineStatus(11, 'active')).rejects.toThrow();
    });
  });
});

describe('MockProvider 가짜 녹음 처리', () => {
  const rec = (id: string, ms: number) => ({
    id,
    startedAt: '2026-11-16T01:30:00.000Z',
    endedAt: null,
    courseName: null,
    sampleRate: 24000,
    bitrate: 48000,
    takes: [{ take: 0, approx_ms: ms, bytes: 100 }],
    parts: [{ take: 0, seq: 0, bytes: 100 }],
    marks: [],
    events: [],
    consentVersion: 'v2-rec',
    consentedAt: '2026-11-16T01:29:00.000Z',
  });

  it('시간이 지나며 올리는 중 → 확인 중 → 받아쓰는 중 → 정리 중 → 정리 끝', async () => {
    let t = 0;
    const p = new MockProvider(clock, undefined, { wall: () => t });
    await p.createRecording(rec('r1', 3_600_000));
    await expect(p.createRecording(rec('r1', 1))).rejects.toMatchObject({ status: 409 });
    const status = async () => (await p.getRecordings({ ids: ['r1'] }))[0]!;
    expect((await status()).status).toBe('uploading');
    expect(await p.listRecordingParts('r1')).toEqual([]);
    t = 5_000;
    expect((await status()).status).toBe('verifying');
    expect(await p.listRecordingParts('r1')).toEqual([{ name: '0-0.aac', size: 100 }]);
    t = 19_000;
    expect(await status()).toMatchObject({ status: 'transcribing', progress: 50 });
    t = 31_000;
    expect((await status()).status).toBe('summarizing');
    t = 40_000;
    expect((await status()).status).toBe('ready');
    expect(await p.setRecordingCourse('r1', '회로이론')).toBe(true);
    expect((await p.getRecordings({ limit: 3 }))[0]!.courseName).toBe('회로이론');
    expect((await p.signRecordingUploads('r1', [{ take: 0, seq: 0 }]))[0]!.url).toMatch(/^mock:/);
  });

  it('2분보다 짧으면 short, 과목 목록은 샘플 과목', async () => {
    let t = 0;
    const p = new MockProvider(clock, undefined, { wall: () => t });
    await p.createRecording(rec('r2', 60_000));
    t = 10_000;
    expect((await p.getRecordings({ ids: ['r2'] }))[0]!.status).toBe('short');
    expect(await p.getCourses()).toEqual(['일반물리학및실험2', '전자기학', '회로이론']);
  });

  it('D-279: 넘겨받기 돌려받기 셋은 목 모드에서 true', async () => {
    const p = new MockProvider(clock);
    expect(await p.handoffTakeOver('t1')).toBe(true);
    expect(await p.handoffTouch('t1')).toBe(true);
    expect(await p.handoffFinish('t1')).toBe(true);
  });
});

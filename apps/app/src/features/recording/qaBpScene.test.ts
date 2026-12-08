import { describe, expect, it } from 'vitest';
import {
  MOCK_DONE_ID,
  MOCK_FAIL_ID,
  MOCK_LECTURE_ROWS,
  MOCK_PHYSICS_ID,
  MOCK_PROGRESS_ID,
} from '../../data/mockLecture';
import { levelUnit, overviewBars, parseLevels } from './levelSeries';
import { listStopped, memoryFs, parseManifest, writeManifest } from './manifest';
import {
  BP_DONE_ID,
  BP_IDLE_NOCOURSE_ID,
  BP_LIVE_ID,
  BP_RECORD_SCENES,
  BP_RING_BARS,
  bpSpeechMeterDb,
  bpSpeechRing,
  bpSpeechSeries,
  buildBpScene,
  isBpRecordScene,
  readQaLive,
} from './qaBpScene';
import { FakeRecorder, RecordingController } from './recordingController';
import { listRowOf, savedCardOf, visibleRows } from './recordingListModel';
import { clockOf, formatTimer, totalMs } from './recordingModel';
import { controlsOf } from './recordingView';

const localMdHm = (iso: string) => {
  const d = new Date(iso);
  return {
    year: d.getFullYear(),
    month: d.getMonth() + 1,
    day: d.getDate(),
    hour: d.getHours(),
    minute: d.getMinutes(),
  };
};

describe('시안 B+ QA 고정 장면(qaBpScene)', () => {
  it('여덟 장면 이름만 인식하고 기존 QA 장면 이름은 건드리지 않는다', () => {
    expect(BP_RECORD_SCENES).toEqual([
      'bp-idle',
      'bp-idle-nocourse',
      'bp-empty',
      'bp-recording',
      'bp-recording-nocourse',
      'bp-paused',
      'bp-done',
      'bp-done-nocourse',
    ]);
    for (const name of BP_RECORD_SCENES) {
      expect(isBpRecordScene(name)).toBe(true);
    }
    for (const legacy of [
      'idle',
      'recording',
      'paused',
      'system',
      'interrupted',
      'recent',
      'failed',
      'consent',
      'uploading',
      undefined,
      '',
    ]) {
      expect(isBpRecordScene(legacy)).toBe(false);
    }
  });

  it('-qaLive 1 일 때만 라이브 파형 모드를 켠다', () => {
    const get = (v: unknown) => (k: string) => (k === 'qaLive' ? v : undefined);
    expect(readQaLive(get('1'))).toBe(true);
    expect(readQaLive(get(1))).toBe(true);
    expect(readQaLive(get('0'))).toBe(false);
    expect(readQaLive(get(undefined))).toBe(false);
  });

  it('bp-idle: 네 건의 과목·기기 시간대 날짜(12/7·12/6·12/3·12/2)·길이·마커·levels·상태', () => {
    const spec = buildBpScene('bp-idle');
    expect(spec.live).toBeNull();
    expect(spec.manifests).toHaveLength(4);
    expect(spec.failIds).toEqual([MOCK_FAIL_ID]);
    expect(spec.stallIds).toEqual([]);

    const [em, circuit, physics, calc] = spec.manifests;
    expect(spec.manifests.map((m) => m.id)).toEqual([
      MOCK_PROGRESS_ID,
      MOCK_DONE_ID,
      MOCK_PHYSICS_ID,
      MOCK_FAIL_ID,
    ]);
    expect(spec.manifests.map((m) => m.course)).toEqual([
      '전자기학',
      '회로이론',
      '과목A',
      '과목D',
    ]);

    // 기기 시간대 기준 날짜·시각
    expect(localMdHm(em!.started_at)).toEqual({
      year: 2026,
      month: 12,
      day: 7,
      hour: 10,
      minute: 44,
    });
    expect(localMdHm(circuit!.started_at)).toEqual({
      year: 2026,
      month: 12,
      day: 6,
      hour: 11,
      minute: 44,
    });
    expect(localMdHm(physics!.started_at)).toEqual({
      year: 2026,
      month: 12,
      day: 3,
      hour: 16,
      minute: 2,
    });
    expect(localMdHm(calc!.started_at)).toEqual({
      year: 2026,
      month: 12,
      day: 2,
      hour: 9,
      minute: 1,
    });

    // 길이(분)
    expect(spec.manifests.map((m) => totalMs(m) / 60_000)).toEqual([75, 75, 68, 72]);

    // 전자기학 중요 표시 2개(18:30·52:10)
    expect(em!.marks).toHaveLength(2);
    expect(em!.marks.map((k) => formatTimer(k.media_ms / 1000))).toEqual(['18:30', '52:10']);

    // 모든 건에 levels가 있고 parseLevels·overviewBars와 맞는다
    for (const m of spec.manifests) {
      expect(m.levels).toBeDefined();
      expect(parseLevels(m.levels)).toEqual(m.levels);
      expect(overviewBars(m.levels, 40)).not.toBeNull();
      // manifest 직렬화·파싱 왕복이 유지된다
      expect(parseManifest(JSON.stringify(m))).toEqual(m);
    }

    // 목 서버 행과 합친 목록 표시(42%·정리 끝·정리 끝·올리기 실패 + 다시 올리기)
    const rowsById = new Map(MOCK_LECTURE_ROWS.map((r) => [r.id, r]));
    const emRow = listRowOf(em!, rowsById.get(em!.id) ?? null);
    const circuitRow = listRowOf(circuit!, rowsById.get(circuit!.id) ?? null);
    const physicsRow = listRowOf(physics!, rowsById.get(physics!.id) ?? null);
    const calcRow = listRowOf(calc!, rowsById.get(calc!.id) ?? null);

    expect(emRow.status).toMatchObject({ kind: 'progress', percent: 42, canRetry: false });
    expect(circuitRow.status).toMatchObject({ kind: 'done', text: '정리 끝', canRetry: false });
    expect(physicsRow.status).toMatchObject({ kind: 'done', text: '정리 끝', canRetry: false });
    expect(calcRow.status).toMatchObject({ kind: 'error', canRetry: true });
  });

  it('bp-idle-nocourse: 맨 위 과목 없음 4% 올리는 중 한 건을 더해 다섯 건(화면 앞 네 건)', () => {
    const spec = buildBpScene('bp-idle-nocourse');
    expect(spec.manifests).toHaveLength(5);
    expect(spec.failIds).toEqual([MOCK_FAIL_ID]);
    expect(spec.stallIds).toEqual([BP_IDLE_NOCOURSE_ID]);

    const top = spec.manifests[0]!;
    expect(top.id).toBe(BP_IDLE_NOCOURSE_ID);
    expect('course' in top).toBe(false);
    expect(top.upload?.course).toBeNull();
    expect(localMdHm(top.started_at)).toEqual({
      year: 2026,
      month: 12,
      day: 7,
      hour: 13,
      minute: 2,
    });
    expect(totalMs(top)).toBe(75 * 60_000);
    expect(top.marks).toHaveLength(3);
    expect(top.levels).toBeDefined();

    // 올리는 중 4%
    const prog = {
      sent: top.upload?.sent.length ?? 0,
      total: top.upload?.parts?.length ?? 0,
      active: 0,
    };
    const row = listRowOf(top, null, prog);
    expect(row.course).toBeNull();
    expect(row.markCount).toBe(3);
    expect(row.status).toMatchObject({ kind: 'progress', percent: 4, canRetry: false });

    // 파일 저장 뒤 listStopped 최신순이 그대로이고 visibleRows는 앞 네 건
    const fs = memoryFs();
    spec.manifests.forEach((m) => writeManifest(fs, m));
    const listed = listStopped(fs);
    expect(listed.map((m) => m.id)).toEqual(spec.manifests.map((m) => m.id));
    expect(visibleRows(listed)).toHaveLength(4);
    expect(visibleRows(listed)[0]!.id).toBe(BP_IDLE_NOCOURSE_ID);
  });

  it('bp-empty: 기록이 하나도 없다', () => {
    const spec = buildBpScene('bp-empty');
    expect(spec.manifests).toEqual([]);
    expect(spec.live).toBeNull();
    expect(spec.failIds).toEqual([]);
    expect(spec.stallIds).toEqual([]);
  });

  it('bp-recording·bp-recording-nocourse·bp-paused: 13:02 시작·41:15 경과·표시 3개·41개 넘는 고리', async () => {
    const rec = buildBpScene('bp-recording');
    const noCourse = buildBpScene('bp-recording-nocourse');
    const paused = buildBpScene('bp-paused');

    expect(rec.manifests).toEqual([]);
    expect(noCourse.manifests).toEqual([]);
    expect(paused.manifests).toEqual([]);

    for (const spec of [rec, noCourse, paused]) {
      const live = spec.live!;
      expect(live.id).toBe(BP_LIVE_ID);
      expect(localMdHm(new Date(live.startedAtMs).toISOString())).toEqual({
        year: 2026,
        month: 12,
        day: 7,
        hour: 13,
        minute: 2,
      });
      expect(formatTimer(live.elapsedMs / 1000)).toBe('41:15');
      expect(live.marksMs.map((ms) => formatTimer(ms / 1000))).toEqual(['12:05', '38:05', '41:11']);
      expect(live.input.name).toBe('iPhone 마이크');
      expect(live.ringUnits.length).toBe(BP_RING_BARS);
      expect(live.ringUnits.length).toBeGreaterThan(41);
      expect(live.ringUnits.every((u) => Number.isFinite(u) && u >= 0 && u <= 1)).toBe(true);
      expect(parseLevels(live.levels)).toEqual(live.levels);
    }

    expect(rec.live!.course).toBe('전자기학');
    expect(rec.live!.paused).toBe(false);
    expect(noCourse.live!.course).toBeNull();
    expect(noCourse.live!.paused).toBe(false);
    expect(paused.live!.course).toBe('전자기학');
    expect(paused.live!.paused).toBe(true);

    // paused 장면을 컨트롤러에 올리면 다시 녹음·끝내기 상태이고 nocourse는 course 칸이 없다
    for (const spec of [noCourse, paused]) {
      const live = spec.live!;
      const fs = memoryFs();
      let last: FakeRecorder | null = null;
      let fakeNow = live.startedAtMs;
      const c = new RecordingController({
        createRecorder: () => (last = new FakeRecorder(() => fakeNow, { current: live.input })),
        env: {
          requestPermission: async () => true,
          setRecordingMode: async () => {},
          freeBytes: () => null,
          notify: () => {},
          isForeground: () => true,
        },
        fs,
        now: () => fakeNow,
        newId: () => live.id,
      });
      await c.start({ version: 'v3-rec', agreed_at: new Date(live.startedAtMs).toISOString() });
      if (live.course !== null) c.setCourse(live.course);
      for (const markMs of live.marksMs) {
        fakeNow = live.startedAtMs + markMs;
        last!.seed(markMs);
        c.mark();
      }
      fakeNow = live.startedAtMs + live.elapsedMs;
      last!.seed(live.elapsedMs);
      c.poll(true);
      if (live.paused) c.pause();
      c.seedLevels(live.ringUnits, live.levels);

      expect(clockOf(c.session!.m.started_at)).toBe('13:02');
      expect(c.input).toBe('iPhone 마이크');
      expect(c.elapsedMs()).toBe(live.elapsedMs);
      expect(c.session!.m.marks).toHaveLength(3);
      expect(c.levelsSnapshot().length).toBeGreaterThan(41);
      if (live.course === null) {
        expect('course' in c.session!.m).toBe(false);
      } else {
        expect(c.session!.m.course).toBe('전자기학');
      }
      if (live.paused) {
        expect(c.session!.phase).toBe('paused');
        expect(controlsOf(c.session!.phase)).toEqual({
          kind: 'round',
          left: 'end',
          main: 'resume',
          right: 'mark',
        });
      }
    }
  });

  it('bp-done·bp-done-nocourse: 13:02–14:17 75분, 표시 3개, 18%(2/11), course 칸만 차이', () => {
    const withCourse = buildBpScene('bp-done');
    const noCourse = buildBpScene('bp-done-nocourse');

    expect(withCourse.manifests).toHaveLength(1);
    expect(noCourse.manifests).toHaveLength(1);
    expect(withCourse.stallIds).toEqual([BP_DONE_ID]);
    expect(noCourse.stallIds).toEqual([BP_DONE_ID]);

    const m1 = withCourse.manifests[0]!;
    const m2 = noCourse.manifests[0]!;

    expect(m1.id).toBe(BP_DONE_ID);
    expect(m2.id).toBe(BP_DONE_ID);
    expect(m1.course).toBe('회로이론');
    expect(m1.upload?.course).toBe('회로이론');
    expect('course' in m2).toBe(false);
    expect(m2.upload?.course).toBeNull();

    expect(localMdHm(m1.started_at)).toEqual({
      year: 2026,
      month: 12,
      day: 7,
      hour: 13,
      minute: 2,
    });
    expect(localMdHm(m1.ended_at!)).toEqual({
      year: 2026,
      month: 12,
      day: 7,
      hour: 14,
      minute: 17,
    });
    expect(totalMs(m1)).toBe(75 * 60_000);
    expect(m1.marks).toHaveLength(3);
    expect(m1.upload?.parts).toHaveLength(11);
    expect(m1.upload?.sent).toHaveLength(2);
    expect(m1.levels).toEqual(m2.levels);

    const card1 = savedCardOf(m1, null, { sent: 2, total: 11, active: 0 });
    const card2 = savedCardOf(m2, null, { sent: 2, total: 11, active: 0 });
    expect(card1.course).toBe('회로이론');
    expect(card1.big).toBe('1:15:00');
    expect(card1.status).toMatchObject({
      kind: 'progress',
      percent: 18,
      label: '올리는 중 18%',
    });
    expect(card2.course).toBeNull();
    expect(card2.courseLabel).toBe('과목 없음');
    expect(card2.status.percent).toBe(18);
  });

  it('결정적: 같은 장면·id는 늘 같은 값을 만들고 다른 id는 다른 파형을 만든다', () => {
    for (const scene of BP_RECORD_SCENES) {
      expect(buildBpScene(scene)).toEqual(buildBpScene(scene));
    }

    const s1 = bpSpeechSeries(MOCK_PROGRESS_ID, 75 * 60_000);
    const s2 = bpSpeechSeries(MOCK_PROGRESS_ID, 75 * 60_000);
    const s3 = bpSpeechSeries(MOCK_DONE_ID, 75 * 60_000);
    expect(s1).toEqual(s2);
    expect(s1).not.toEqual(s3);

    const r1 = bpSpeechRing(BP_LIVE_ID, 64);
    const r2 = bpSpeechRing(BP_LIVE_ID, 64);
    expect(r1).toEqual(r2);

    const meterA = bpSpeechMeterDb(BP_LIVE_ID);
    const meterB = bpSpeechMeterDb(BP_LIVE_ID);
    for (const ms of [0, 125, 1000, 60_000, 2_475_000]) {
      const db = meterA(ms);
      expect(db).toBe(meterB(ms));
      expect(db).toBeGreaterThanOrEqual(-60);
      expect(db).toBeLessThanOrEqual(0);
      expect(levelUnit(db)).not.toBeNull();
    }
  });
});

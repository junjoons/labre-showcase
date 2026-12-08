import { describe, expect, it } from 'vitest';
import {
  manifestPath,
  memoryFs,
  parseManifest,
  readManifest,
  findUnfinished,
  listStopped,
  writeManifest,
} from './manifest';
import {
  FakeRecorder,
  LEVEL_SAMPLE_MS,
  LEVEL_SAMPLE_MS_REDUCED,
  RecordingController,
  type RecEnv,
} from './recordingController';
import { readRecConsent, saveRecConsent, REC_CONSENT, REC_DATA_NOTE } from './recConsent';
import { END_MS, WARN_MS, type Manifest } from './recordingModel';

const T0 = Date.parse('2026-11-16T01:31:00Z');

function setup(
  opts: {
    foreground?: boolean;
    permission?: boolean;
    reject?: (rate: number) => boolean;
    meter?: (ms: number) => number | undefined;
  } = {},
) {
  let now = T0;
  const clock = { now: () => now, go: (ms: number) => void (now += ms) };
  const fs = memoryFs();
  const recorders: FakeRecorder[] = [];
  const notes: string[] = [];
  const state = { foreground: opts.foreground ?? true };
  const env: RecEnv = {
    requestPermission: async () => opts.permission ?? true,
    setRecordingMode: async () => {},
    freeBytes: () => 5e9,
    notify: (title) => void notes.push(title),
    isForeground: () => state.foreground,
  };
  let n = 0;
  let files = 0;
  const make = (fsPort = fs) =>
    new RecordingController({
      createRecorder: () => {
        const r = new FakeRecorder(clock.now, {
          reject: opts.reject ? (s) => opts.reject!(s.sampleRate) : undefined,
          name: () => `recording-${++files}`,
          inputs: [
            { name: 'iPhone 마이크', type: 'MicrophoneBuiltIn', uid: 'b' },
            { name: 'AirPods', type: 'BluetoothHFP', uid: 'p' },
          ],
          current: { name: 'AirPods', type: 'BluetoothHFP', uid: 'p' },
          meter: opts.meter,
        });
        recorders.push(r);
        return r;
      },
      env,
      fs: fsPort,
      now: clock.now,
      newId: () => `rec${++n}`,
    });
  return { c: make(), make, clock, fs, recorders, notes, state };
}

const saved = (fs: ReturnType<typeof memoryFs>, id: string) =>
  parseManifest(fs.read(manifestPath(id)))!;

describe('가짜 녹음기로 녹음 한 건', () => {
  it('시작→표시→일시정지 중 표시→재개→system_pause→복구→새 조각→끝 순서에서 manifest와 표시 시각', async () => {
    const t = setup();
    const consent = { version: 'v2-rec', agreed_at: new Date(T0).toISOString() };
    expect(await t.c.start(consent)).toBe('ok');
    // 에어팟 HFP 입력이면 내장 마이크로 바꾼다
    expect(t.recorders[0]!.selectedInput).toBe('b');
    expect(t.c.input).toBe('iPhone 마이크');
    expect(t.recorders[0]!.prepared[0]).toEqual({
      settings: { sampleRate: 24000, bitRate: 48000, numberOfChannels: 1, extension: '.aac' },
      file: 'ExpoAudio/recording-1.aac',
    });

    t.clock.go(60_000);
    t.c.mark(); // 1:00
    t.clock.go(30_000);
    t.c.pause(); // 1:30에 멈춤
    t.clock.go(120_000);
    t.c.mark(); // 일시정지 중 표시 → 정지 직전 1:30
    t.c.resume();
    t.clock.go(30_000);
    t.recorders[0]!.systemPause(); // 2:00에 전화
    t.clock.go(1_000);
    t.c.poll(true);
    expect(t.c.session!.phase).toBe('system_paused');
    t.c.resume(); // [다시 녹음]
    t.clock.go(60_000);
    t.c.poll(true); // 3:00

    let m = saved(t.fs, 'rec1');
    expect(m.status).toBe('recording');
    expect(m.marks.map((k) => [k.take, k.media_ms, k.created_while])).toEqual([
      [0, 60_000, 'recording'],
      [0, 90_000, 'paused'],
    ]);
    expect(m.consent).toEqual(consent);

    // 앱이 죽었다: 살아 있는 녹음기 없이 다음 실행
    const t2 = t.make();
    const found = t2.restore();
    expect(found?.id).toBe('rec1');
    expect(t2.session!.phase).toBe('interrupted');
    expect(saved(t.fs, 'rec1').status).toBe('recovered');

    // [이어서 녹음] → 새 조각, 표시 시각은 앞 조각 길이를 더한다
    expect(await t2.continueRecovered()).toBe('ok');
    expect(t.recorders.at(-1)!.prepared[0]!.file).toBe('ExpoAudio/recording-2.aac');
    t.clock.go(10_000);
    t2.mark();
    t.clock.go(5_000);
    const done = await t2.end();
    expect(done).toEqual({ id: 'rec1', ms: 195_000 });
    expect(t2.session).toBeNull();

    m = saved(t.fs, 'rec1');
    expect(m.status).toBe('stopped');
    expect(m.takes).toEqual([
      { file: 'ExpoAudio/recording-1.aac', offset_ms: 0, duration_ms: 180_000 },
      { file: 'ExpoAudio/recording-2.aac', offset_ms: 180_000, duration_ms: 15_000 },
    ]);
    // (take, take 안 시각). 전체 시각은 워커가 take별 실제 길이로 계산한다
    expect(m.marks.map((k) => [k.take, k.media_ms])).toEqual([
      [0, 60_000],
      [0, 90_000],
      [1, 10_000],
    ]);
    expect(m.events.map((e) => [e.type, e.take, e.media_ms])).toEqual([
      ['start', 0, 0],
      ['pause', 0, 90_000],
      ['resume', 0, 90_000],
      ['system_pause', 0, 120_000],
      ['resume_after_system', 0, 120_000],
      ['recovered', 0, 180_000],
      ['new_take', 1, 0],
      ['stop', 1, 15_000],
    ]);
    expect(findUnfinished(t.fs)).toBeNull();
    expect(t.recorders.at(-1)!.released).toBe(true); // 죽은 앞 실행의 녹음기는 놓을 수 없다
  });

  it('미디어 서비스 리셋이면 새 조각으로 이어 녹음하고 사건에 남긴다', async () => {
    const t = setup();
    await t.c.start(null);
    t.clock.go(40_000);
    t.c.poll(true);
    t.recorders[0]!.resetMedia();
    await Promise.resolve();
    await Promise.resolve();
    t.clock.go(20_000);
    t.c.poll(true);
    const m = t.c.session!.m;
    expect(m.takes.map((k) => [k.file, k.offset_ms, k.duration_ms])).toEqual([
      ['ExpoAudio/recording-1.aac', 0, 40_000],
      ['ExpoAudio/recording-2.aac', 40_000, 20_000],
    ]);
    expect(m.events.map((e) => e.type)).toEqual(['start', 'new_take']);
  });

  it('끊긴 녹음 [끝내기]는 stopped로 닫는다', async () => {
    const t = setup();
    await t.c.start(null);
    t.clock.go(30_000);
    t.c.mark();
    const t2 = t.make();
    t2.restore();
    expect(await t2.end()).toEqual({ id: 'rec1', ms: 30_000 });
    expect(saved(t.fs, 'rec1').status).toBe('stopped');
    expect(t.make().restore()).toBeNull();
  });

  it('백그라운드 system_pause는 로컬 알림을 한 번만 보내고 상태가 바뀔 때만 화면에 알린다', async () => {
    const t = setup();
    await t.c.start(null);
    let emits = 0;
    t.c.subscribe(() => void emits++);
    t.state.foreground = false;
    t.clock.go(10_000);
    t.c.poll(false);
    expect(emits).toBe(0);
    t.recorders[0]!.systemPause();
    t.clock.go(10_000);
    t.c.poll(false);
    t.clock.go(10_000);
    t.c.poll(false);
    expect(t.notes).toEqual(['녹음이 멈췄어요']);
    expect(emits).toBe(1);
  });

  it('3시간 30분에 안내, 3시간 55분에 자동으로 끝낸다', async () => {
    const t = setup();
    await t.c.start(null);
    t.state.foreground = false;
    t.clock.go(WARN_MS);
    t.c.poll(false);
    expect(t.c.warned).toBe(true);
    t.clock.go(END_MS - WARN_MS);
    t.c.poll(false);
    await new Promise((r) => setTimeout(r, 0));
    expect(t.c.session).toBeNull();
    expect(saved(t.fs, 'rec1').status).toBe('stopped');
    expect(t.notes).toEqual(['녹음이 3시간 30분을 넘었어요', '녹음을 끝내고 저장했어요']);
  });

  it('녹음은 화면에 떠 있을 때만 시작하고, 권한이 없으면 시작하지 않는다', async () => {
    expect(await setup({ foreground: false }).c.start(null)).toBe('background');
    const t = setup({ permission: false });
    expect(await t.c.start(null)).toBe('denied');
    expect(t.c.session).toBeNull();
  });

  it('설정은 24kHz·48kbps 하나: 거부되면 다른 값으로 내려가지 않고 error, 녹음기를 놓는다', async () => {
    const t = setup({ reject: (rate) => rate === 24000 });
    expect(await t.c.start(null)).toBe('error');
    expect(t.c.session).toBeNull();
    expect(t.recorders[0]!.released).toBe(true);
    expect(t.recorders[0]!.prepared).toEqual([]);
  });
});

describe('manifest 파일', () => {
  const base = (): Manifest => ({
    v: 1,
    id: 'r1',
    started_at: new Date(T0).toISOString(),
    settings: { sampleRate: 24000, bitRate: 48000, numberOfChannels: 1, extension: '.aac' },
    takes: [{ file: 'ExpoAudio/r1-1.aac', offset_ms: 0, duration_ms: 0 }],
    marks: [],
    events: [],
    status: 'recording',
    health_at: new Date(T0).toISOString(),
    consent: null,
  });

  it('임시 파일에 쓰고 이름을 바꿔 남는 임시 파일이 없다', () => {
    const fs = memoryFs();
    writeManifest(fs, base());
    expect([...fs.files.keys()]).toEqual(['recordings/r1/manifest.json']);
  });

  it('이름 바꾸기 도중 죽어 임시 파일만 있으면 그것을 읽는다', () => {
    const fs = memoryFs();
    fs.write('recordings/r1/manifest.json.tmp', JSON.stringify(base()));
    expect(readManifest(fs, 'r1')?.id).toBe('r1');
    expect(findUnfinished(fs)?.id).toBe('r1');
  });

  it('절대 경로 조각은 쓰지도 읽지도 않는다', () => {
    const fs = memoryFs();
    const bad = {
      ...base(),
      takes: [{ file: '/var/mobile/Containers/x.aac', offset_ms: 0, duration_ms: 0 }],
    };
    expect(() => writeManifest(fs, bad)).toThrow();
    expect(parseManifest(JSON.stringify(bad))).toBeNull();
    expect(
      parseManifest(
        JSON.stringify({
          ...base(),
          takes: [{ file: 'file:///x.aac', offset_ms: 0, duration_ms: 0 }],
        }),
      ),
    ).toBeNull();
    expect(parseManifest('{깨진')).toBeNull();
  });

  it('끝난 녹음을 최근 것부터 나열한다', () => {
    const fs = memoryFs();
    writeManifest(fs, {
      ...base(),
      id: 'a',
      started_at: '2026-11-15T00:00:00.000Z',
      status: 'stopped',
    });
    writeManifest(fs, {
      ...base(),
      id: 'b',
      started_at: '2026-11-16T00:00:00.000Z',
      status: 'stopped',
    });
    writeManifest(fs, { ...base(), id: 'c', started_at: '2026-11-17T00:00:00.000Z' });
    expect(listStopped(fs).map((m) => m.id)).toEqual(['b', 'a']);
  });

  it('끝나지 않은 것 중 가장 최근 것을 찾는다', () => {
    const fs = memoryFs();
    writeManifest(fs, { ...base(), id: 'old', started_at: '2026-11-15T00:00:00.000Z' });
    writeManifest(fs, { ...base(), id: 'new', started_at: '2026-11-16T00:00:00.000Z' });
    writeManifest(fs, {
      ...base(),
      id: 'done',
      started_at: '2026-11-17T00:00:00.000Z',
      status: 'stopped',
    });
    expect(findUnfinished(fs)?.id).toBe('new');
  });
});

describe('첫 녹음 전 책임 문구 동의', () => {
  it('버전과 시각으로 저장하고 버전이 바뀌면 다시 묻는다', () => {
    const data: Record<string, unknown> = {};
    const store = {
      get: (k: string) => data[k],
      set: (v: Record<string, unknown>) => void Object.assign(data, v),
    };
    expect(readRecConsent(store)).toBeNull();
    const c = saveRecConsent(store, T0);
    expect(c).toEqual({ version: REC_CONSENT.version, agreed_at: new Date(T0).toISOString() });
    expect(readRecConsent(store)).toEqual(c);
    data['labre.recConsent'] = JSON.stringify({ version: 'v0-old', agreed_at: 'x' });
    expect(readRecConsent(store)).toBeNull();
  });

  it('v2-rec에 동의한 사람은 v3-rec에서 다시 본다', () => {
    const data: Record<string, unknown> = {
      'labre.recConsent': JSON.stringify({
        version: 'v2-rec',
        agreed_at: '2026-11-16T01:29:00.000Z',
      }),
    };
    const store = {
      get: (k: string) => data[k],
      set: (v: Record<string, unknown>) => void Object.assign(data, v),
    };
    expect(readRecConsent(store)).toBeNull();
    expect(saveRecConsent(store, T0).version).toBe('v3-rec');
    expect(readRecConsent(store)?.version).toBe('v3-rec');
  });

  it('지우기 줄은 다글로 사본을 Labre가 못 지운다고 밝힌다(v3-rec), 1~3번 줄과 제목·버튼은 그대로', () => {
    expect(REC_CONSENT.version).toBe('v3-rec');
    expect(REC_CONSENT.lines.slice(0, 3)).toEqual([
      '수업 녹음 허락(교수님·학교 규정)은 학생 본인 몫이에요.',
      '녹음은 받아쓰기 업체 다글로(액션파워)가, 받아쓴 글은 Anthropic(Claude)이 처리해요.',
      '받아쓴 글은 내 계정에만 남아요. 서버에 올린 녹음은 받아쓴 뒤 지우고, 폰의 원본은 남아요.',
    ]);
    expect(REC_CONSENT.lines[3]).toBe(
      '설정 › 내 데이터 모두 삭제로 Labre의 자료와 이 폰의 녹음 파일을 지울 수 있어요. 다글로가 받아쓰려고 가진 사본은 Labre가 지울 수 없고, 업체 안내 기준 최대 3개월 보관돼요.',
    );
    expect(REC_CONSENT.title).toBe('녹음 전에 확인해 주세요');
    expect(REC_CONSENT.agree).toBe('동의하고 녹음');
    expect(REC_CONSENT.cancel).toBe('취소');
  });

  it('녹음 끝 화면 안내도 같은 사실: 다글로 사본은 최대 3개월 뒤 지워진다', () => {
    expect(REC_DATA_NOTE).toBe(
      '받아쓴 글은 내 계정에만 남아요. 서버에 올린 녹음은 받아쓴 뒤 지우고, 폰의 원본은 남아요. 설정 › 내 데이터 모두 삭제로 Labre의 자료와 이 폰의 녹음 파일을 지울 수 있어요. 다글로 쪽 사본은 최대 3개월 뒤에 지워져요.',
    );
    expect(REC_DATA_NOTE).not.toMatch(/모두 삭제로 지울 수 있어요/);
  });

  it('문구는 허락·처리 업체·내 계정에만·지우기 네 줄, 서버 녹음은 받아쓴 뒤 지운다', () => {
    expect(REC_CONSENT.lines).toHaveLength(4);
    expect(REC_CONSENT.lines.join(' ')).toMatch(/다글로\(액션파워\).*Anthropic\(Claude\)/);
    expect(REC_CONSENT.lines).toContain(
      '받아쓴 글은 내 계정에만 남아요. 서버에 올린 녹음은 받아쓴 뒤 지우고, 폰의 원본은 남아요.',
    );
    expect(REC_CONSENT.lines.join(' ')).not.toContain('녹음과 받아쓴 글은 내 계정에만');
  });
});

describe('소리 크기 고리·10초 시계열 저장', () => {
  it('샘플링 상수와 FakeRecorder의 setMetering·meter 옵션을 지원한다', () => {
    expect(LEVEL_SAMPLE_MS).toBe(125);
    expect(LEVEL_SAMPLE_MS_REDUCED).toBe(1000);

    let now = T0;
    const plain = new FakeRecorder(() => now);
    expect('metering' in plain.status()).toBe(false);
    plain.setMetering(-24);
    expect(plain.status().metering).toBe(-24);
    plain.setMetering(undefined);
    expect('metering' in plain.status()).toBe(false);

    const dynamic = new FakeRecorder(() => now, {
      meter: (ms) => (ms < 1000 ? -30 : undefined),
    });
    dynamic.record();
    expect(dynamic.status().metering).toBe(-30);
    now += 1000;
    expect('metering' in dynamic.status()).toBe(false);
  });

  it('녹음 중 125ms 간격 sampleLevel 80번이면 첫 칸 평균이 기대값이고 고리 크기는 80이다', async () => {
    const t = setup({
      meter: (ms) => (Math.floor(ms / LEVEL_SAMPLE_MS) % 2 === 0 ? -36 : -12),
    });
    await t.c.start(null);

    for (let i = 0; i < 80; i++) {
      t.c.sampleLevel();
      t.clock.go(LEVEL_SAMPLE_MS);
    }

    const snap1 = t.c.levelsSnapshot();
    const snap2 = t.c.levelsSnapshot();
    expect(snap1).toBe(snap2); // version 불변이면 같은 배열 참조
    expect(snap1).toHaveLength(80);
    expect(snap1[0]).toBeCloseTo(0.4, 5);
    expect(snap1[1]).toBeCloseTo(0.8, 5);

    // 다음 샘플이 들어오면 새 배열 참조를 돌려준다
    t.c.sampleLevel();
    const snap3 = t.c.levelsSnapshot();
    expect(snap3).not.toBe(snap1);
    expect(snap3).toHaveLength(81);

    await t.c.end();
    // 끝낸 뒤에는 마지막 칸까지 포함해 저장되고 고리는 비워진다
    const m = readManifest(t.fs, 'rec1')!;
    expect(m.levels).toEqual({ stepMs: 10_000, v: [60, 40] });
    expect(t.c.levelsSnapshot()).toEqual([]);
  });

  it('일시정지·system_paused·interrupted·세션 없음·busy에서 sampleLevel은 고리·builder를 안 바꾸고 재개 뒤 이어 쌓는다', async () => {
    const t = setup();
    // 세션 없음
    t.c.sampleLevel();
    expect(t.c.levelsSnapshot()).toEqual([]);

    await t.c.start(null);
    t.recorders[0]!.setMetering(-30); // unit 0.5
    let levelNotifies = 0;
    t.c.subscribeLevel(() => void levelNotifies++);

    for (let i = 0; i < 32; i++) {
      t.c.sampleLevel();
      t.clock.go(LEVEL_SAMPLE_MS);
    }
    const beforePause = t.c.levelsSnapshot();
    expect(beforePause).toHaveLength(32);
    expect(levelNotifies).toBe(32);

    // 일시정지 중 호출은 무시된다
    t.c.pause();
    t.recorders[0]!.setMetering(-6); // unit 0.9 — 들어가면 평균이 올라간다
    t.clock.go(60_000);
    for (let i = 0; i < 10; i++) t.c.sampleLevel();
    expect(t.c.levelsSnapshot()).toBe(beforePause);
    expect(levelNotifies).toBe(32);

    // 재개 뒤 이어 쌓인다(벽시계 64초가 아니라 녹음 시각 4초대)
    t.c.resume();
    t.recorders[0]!.setMetering(-30);
    t.clock.go(LEVEL_SAMPLE_MS);
    t.c.sampleLevel();
    expect(t.c.levelsSnapshot()).toHaveLength(33);
    expect(levelNotifies).toBe(33);

    // system_paused 중에도 무시된다
    t.recorders[0]!.systemPause();
    t.clock.go(1_000);
    t.c.poll(true);
    expect(t.c.session!.phase).toBe('system_paused');
    const beforeSysPause = t.c.levelsSnapshot();
    t.recorders[0]!.setMetering(-6);
    t.c.sampleLevel();
    expect(t.c.levelsSnapshot()).toBe(beforeSysPause);

    // 다시 녹음 후 10초대로 넘어가면 둘째 칸에 쌓인다
    t.c.resume();
    t.clock.go(6_000); // 누적 ~10.125s
    t.recorders[0]!.setMetering(-12); // unit 0.8
    t.c.sampleLevel();

    // busy(비동기 end 진행 중)에도 무시된다
    let releaseStop!: () => void;
    const origStop = t.recorders[0]!.stop.bind(t.recorders[0]!);
    t.recorders[0]!.stop = () =>
      new Promise<void>((resolve) => {
        releaseStop = () => void origStop().then(resolve);
      });
    const ending = t.c.end();
    const beforeBusy = t.c.levelsSnapshot();
    t.recorders[0]!.setMetering(0);
    t.c.sampleLevel();
    expect(t.c.levelsSnapshot()).toBe(beforeBusy);
    releaseStop();
    await ending;

    const m = readManifest(t.fs, 'rec1')!;
    expect(m.levels).toEqual({ stepMs: 10_000, v: [50, 80] });
  });

  it('끝난 manifest에 levels가 있고 기존 칸과 writeManifest 호출 횟수가 metering 없는 시나리오와 똑같다', async () => {
    const runScenario = async (withMeter: boolean) => {
      const t = setup(withMeter ? { meter: () => -24 } : {});
      let manifestWrites = 0;
      const countedFs = {
        ...t.fs,
        move: (from: string, to: string) => {
          if (to === manifestPath('rec1')) manifestWrites += 1;
          t.fs.move(from, to);
        },
      };
      const c = t.make(countedFs);
      const consent = { version: 'v3-rec', agreed_at: new Date(T0).toISOString() };
      await c.start(consent);

      for (let i = 0; i < 80; i++) {
        if (withMeter) c.sampleLevel();
        t.clock.go(LEVEL_SAMPLE_MS);
        if ((i + 1) % 8 === 0) c.poll(true);
      }
      c.mark();
      t.clock.go(2_000);
      c.pause();
      t.clock.go(5_000);
      c.mark();
      c.resume();
      for (let i = 0; i < 40; i++) {
        if (withMeter) c.sampleLevel();
        t.clock.go(LEVEL_SAMPLE_MS);
        if ((i + 1) % 8 === 0) c.poll(true);
      }
      await c.end();
      return { manifest: readManifest(t.fs, 'rec1')!, manifestWrites };
    };

    const withoutMeter = await runScenario(false);
    const withMeter = await runScenario(true);

    expect(withMeter.manifestWrites).toBe(withoutMeter.manifestWrites);
    expect(withMeter.manifest.levels).toEqual({ stepMs: 10_000, v: [60, 60] });
    expect('levels' in withoutMeter.manifest).toBe(false);

    const { levels: _levels, ...existingFields } = withMeter.manifest;
    expect(existingFields).toEqual(withoutMeter.manifest);
  });

  it('metering이 없는 녹음기면 levels 키가 없고 고리가 비어 있다', async () => {
    const t = setup();
    await t.c.start(null);
    let levelNotifies = 0;
    t.c.subscribeLevel(() => void levelNotifies++);

    for (let i = 0; i < 80; i++) {
      t.c.sampleLevel();
      t.clock.go(LEVEL_SAMPLE_MS);
    }
    t.c.poll(true);
    expect(t.c.levelsSnapshot()).toEqual([]);
    expect(levelNotifies).toBe(0);

    await t.c.end();
    const m = readManifest(t.fs, 'rec1')!;
    expect(m.levels).toBeUndefined();
    expect('levels' in m).toBe(false);
    expect(t.fs.read(manifestPath('rec1'))).not.toContain('"levels"');
  });

  it('sampleLevel은 subscribe 알림을 한 번도 안 보내고 subscribeLevel만 보낸다', async () => {
    const t = setup({ meter: () => -30 });
    await t.c.start(null);

    let stateEmits = 0;
    let levelEmits = 0;
    t.c.subscribe(() => void stateEmits++);
    const offLevel = t.c.subscribeLevel(() => void levelEmits++);

    for (let i = 0; i < 10; i++) {
      t.c.sampleLevel();
      t.clock.go(LEVEL_SAMPLE_MS);
    }
    expect(stateEmits).toBe(0);
    expect(levelEmits).toBe(10);

    offLevel();
    t.c.sampleLevel();
    expect(stateEmits).toBe(0);
    expect(levelEmits).toBe(10);
  });

  it('백그라운드 poll(false)은 builder에 더하되 고리에는 넣지 않는다', async () => {
    const t = setup({ meter: () => -18 }); // unit 0.7
    await t.c.start(null);
    let levelEmits = 0;
    t.c.subscribeLevel(() => void levelEmits++);

    t.state.foreground = false;
    t.clock.go(10_000);
    t.c.poll(false);
    t.clock.go(10_000);
    t.c.poll(false);

    expect(t.c.levelsSnapshot()).toEqual([]);
    expect(levelEmits).toBe(0);

    await t.c.end();
    expect(readManifest(t.fs, 'rec1')!.levels).toEqual({ stepMs: 10_000, v: [null, 70, 70] });
  });

  it('복구 뒤 이어 녹음하면 levels가 이어지고, 끊긴 상태에서 끝내면 기존 levels가 그대로 남는다', async () => {
    const t = setup({
      meter: (ms) => (ms < 10_000 ? -30 : -18),
    });
    await t.c.start(null);
    for (let i = 0; i < 160; i++) {
      t.c.sampleLevel();
      t.clock.go(LEVEL_SAMPLE_MS);
    }
    // 19.875초까지 0~20초 구간 두 칸을 채우고, 20초 직전 값으로 persist
    t.recorders[0]!.setMetering(undefined);
    t.c.poll(true); // takes[0].duration_ms = 20_000, levels = [50, 70]
    expect(readManifest(t.fs, 'rec1')!.levels).toEqual({ stepMs: 10_000, v: [50, 70] });

    // 복구 뒤 끊긴 상태에서 바로 [끝내기]: 있는 levels 그대로 남는다
    const snapshotFiles = new Map(t.fs.files);
    const tEnd = t.make();
    tEnd.restore();
    tEnd.sampleLevel(); // interrupted 상태에서는 무시
    expect(tEnd.levelsSnapshot()).toEqual([]);
    await tEnd.end();
    expect(readManifest(t.fs, 'rec1')!.levels).toEqual({ stepMs: 10_000, v: [50, 70] });

    // 같은 디스크 상태로 되돌려 복구 뒤 [이어서 녹음]: builder 이어 받고 고리는 새로 쌓는다
    t.fs.files.clear();
    snapshotFiles.forEach((v, k) => void t.fs.files.set(k, v));
    const tCont = t.make();
    tCont.restore();
    expect(await tCont.continueRecovered()).toBe('ok');
    expect(tCont.levelsSnapshot()).toEqual([]);

    t.recorders.at(-1)!.setMetering(-6); // unit 0.9
    for (let i = 0; i < 40; i++) {
      tCont.sampleLevel();
      t.clock.go(LEVEL_SAMPLE_MS);
    }
    expect(tCont.levelsSnapshot()).toHaveLength(40);
    await tCont.end();
    expect(readManifest(t.fs, 'rec1')!.levels).toEqual({ stepMs: 10_000, v: [50, 70, 90] });
  });

  it('미디어 서비스 리셋 뒤 새 조각에서도 시각이 이어져 builder 칸이 뒤로 가지 않는다', async () => {
    const t = setup();
    await t.c.start(null);
    t.recorders[0]!.setMetering(-30); // unit 0.5
    for (let i = 0; i < 80; i++) {
      t.c.sampleLevel();
      t.clock.go(LEVEL_SAMPLE_MS);
    }
    // 10초 시점 poll(metering 잠시 비워 2번째 칸을 미리 열지 않고 take[0] 길이 10초만 반영)
    t.recorders[0]!.setMetering(undefined);
    t.c.poll(true);

    // poll 없이 sampleLevel로 22초대까지 진행한 뒤 리셋이 와도 칸이 뒤로 가지 않는다
    t.recorders[0]!.setMetering(-18); // unit 0.7
    t.clock.go(2_000); // 12s (take 0)
    t.c.sampleLevel(); // bucket 1 = 70
    t.clock.go(10_000); // 22s (take 0)
    t.c.sampleLevel(); // bucket 2 = 70

    t.recorders[0]!.resetMedia();
    await Promise.resolve();
    await Promise.resolve();

    // 리셋 뒤 새 조각의 offset_ms는 마지막 poll 기준 10s지만 levelMs는 22s라 칸이 뒤로 가지 않는다
    t.recorders[0]!.setMetering(-6); // unit 0.9
    t.clock.go(1_000); // rawMs = 11s < levelMs(22s) → 22s(bucket 2)에 이어지고 bucket 1을 건드리지 않는다
    t.c.sampleLevel();
    t.clock.go(20_000); // rawMs = 31s → bucket 3 = 90
    t.c.sampleLevel();

    await t.c.end();
    const m = readManifest(t.fs, 'rec1')!;
    expect(m.levels).toEqual({ stepMs: 10_000, v: [50, 70, 80, 90] });
  });

  it('옛 manifest(levels 없음)로 restore·continueRecovered·end가 던지지 않는다', async () => {
    const oldManifest: Manifest = {
      v: 1,
      id: 'legacy1',
      started_at: new Date(T0).toISOString(),
      settings: { sampleRate: 24000, bitRate: 48000, numberOfChannels: 1, extension: '.aac' },
      takes: [{ file: 'ExpoAudio/legacy-1.aac', offset_ms: 0, duration_ms: 30_000 }],
      marks: [],
      events: [{ type: 'start', wall_ts: new Date(T0).toISOString(), take: 0, media_ms: 0 }],
      status: 'recording',
      health_at: new Date(T0 + 30_000).toISOString(),
      consent: null,
    };

    // (1) 복구 → 바로 끝내기
    const t1 = setup();
    writeManifest(t1.fs, oldManifest);
    expect(t1.c.restore()?.id).toBe('legacy1');
    expect(await t1.c.end()).toEqual({ id: 'legacy1', ms: 30_000 });
    const m1 = readManifest(t1.fs, 'legacy1')!;
    expect(m1.status).toBe('stopped');
    expect('levels' in m1).toBe(false);

    // (2) 복구 → 이어서 녹음(metering 있음) → 끝내기
    const t2 = setup({ meter: () => -30 });
    writeManifest(t2.fs, oldManifest);
    expect(t2.c.restore()?.id).toBe('legacy1');
    expect(await t2.c.continueRecovered()).toBe('ok');
    t2.c.sampleLevel();
    t2.clock.go(5_000);
    expect(await t2.c.end()).toEqual({ id: 'legacy1', ms: 35_000 });
    const m2 = readManifest(t2.fs, 'legacy1')!;
    expect(m2.status).toBe('stopped');
    expect(m2.levels).toEqual({ stepMs: 10_000, v: [null, null, null, 50] });
  });
});

describe('녹음 중 과목 고르기(setCourse)', () => {
  it('세션이 없을 때 setCourse는 던지지 않고 아무 일도 하지 않는다', () => {
    const t = setup();
    let emits = 0;
    t.c.subscribe(() => void emits++);
    expect(() => t.c.setCourse('회로이론')).not.toThrow();
    expect(() => t.c.setCourse(null)).not.toThrow();
    expect(emits).toBe(0);
    expect(t.fs.files.size).toBe(0);
  });

  it('과목을 고른 채 pause → resume → end 하면 끝난 manifest.course가 유지된다', async () => {
    const t = setup();
    await t.c.start(null);
    let emits = 0;
    t.c.subscribe(() => void emits++);

    t.c.setCourse('  회로이론  ');
    expect(emits).toBe(1);
    expect(t.c.session!.m.course).toBe('회로이론');
    expect(saved(t.fs, 'rec1').course).toBe('회로이론');

    t.clock.go(10_000);
    t.c.pause();
    t.clock.go(5_000);
    t.c.resume();
    t.clock.go(10_000);
    await t.c.end();

    const m = saved(t.fs, 'rec1');
    expect(m.status).toBe('stopped');
    expect(m.course).toBe('회로이론');
  });

  it('끊긴 녹음 복구와 continueRecovered를 거쳐도 course가 유지되고 지울 수도 있다', async () => {
    const t = setup();
    await t.c.start(null);
    t.c.setCourse('전자기학');
    t.clock.go(20_000);
    t.c.poll(true);

    const t2 = t.make();
    const restored = t2.restore();
    expect(restored?.course).toBe('전자기학');
    expect(await t2.continueRecovered()).toBe('ok');
    expect(t2.session!.m.course).toBe('전자기학');

    t.clock.go(10_000);
    await t2.end();
    expect(saved(t.fs, 'rec1').course).toBe('전자기학');

    // 과목 없음으로 지우기
    const t3 = setup();
    await t3.c.start(null);
    t3.c.setCourse('물리학');
    expect(saved(t3.fs, 'rec1').course).toBe('물리학');
    t3.c.setCourse('과목 없음');
    expect('course' in saved(t3.fs, 'rec1')).toBe(false);
    await t3.c.end();
    expect('course' in saved(t3.fs, 'rec1')).toBe(false);
  });

  it('옛 manifest(course 없음)로 restore·end가 던지지 않는다', async () => {
    const oldManifest: Manifest = {
      v: 1,
      id: 'legacy-no-course',
      started_at: new Date(T0).toISOString(),
      settings: { sampleRate: 24000, bitRate: 48000, numberOfChannels: 1, extension: '.aac' },
      takes: [{ file: 'ExpoAudio/legacy-no-course-1.aac', offset_ms: 0, duration_ms: 45_000 }],
      marks: [],
      events: [{ type: 'start', wall_ts: new Date(T0).toISOString(), take: 0, media_ms: 0 }],
      status: 'recording',
      health_at: new Date(T0 + 45_000).toISOString(),
      consent: null,
    };
    const t = setup();
    writeManifest(t.fs, oldManifest);
    const restored = t.c.restore();
    expect(restored?.id).toBe('legacy-no-course');
    expect('course' in restored!).toBe(false);
    expect(await t.c.end()).toEqual({ id: 'legacy-no-course', ms: 45_000 });
    const done = readManifest(t.fs, 'legacy-no-course')!;
    expect(done.status).toBe('stopped');
    expect('course' in done).toBe(false);
  });
});

describe('시험·QA용 seedLevels(units, series)', () => {
  it('고리를 41개 넘게 미리 채우고 subscribeLevel만 한 번 알리며 series 없이 subscribe는 부르지 않는다', async () => {
    const t = setup();
    await t.c.start(null);

    let stateEmits = 0;
    let levelEmits = 0;
    t.c.subscribe(() => void stateEmits++);
    t.c.subscribeLevel(() => void levelEmits++);

    const units = Array.from({ length: 64 }, (_, i) => (i % 10) / 10);
    t.c.seedLevels(units);

    expect(t.c.levelsSnapshot()).toEqual(units);
    expect(t.c.levelsSnapshot().length).toBeGreaterThan(41);
    expect(levelEmits).toBe(1);
    expect(stateEmits).toBe(0);
    expect('levels' in t.c.session!.m).toBe(false);

    // 빈 배열로 다시 채우면 고리가 비워진다
    t.c.seedLevels([]);
    expect(t.c.levelsSnapshot()).toEqual([]);
    expect(levelEmits).toBe(2);
  });

  it('series를 함께 주면 manifest.levels에 저장되고 일시정지·끝내기 뒤에도 남는다', async () => {
    const t = setup();
    await t.c.start(null);
    t.clock.go(30_000);
    t.c.poll(true);
    t.c.pause();

    let stateEmits = 0;
    let levelEmits = 0;
    t.c.subscribe(() => void stateEmits++);
    t.c.subscribeLevel(() => void levelEmits++);

    const units = [0.2, 0.8, Number.NaN, -0.5, 1.5];
    const series = { stepMs: 10_000 as const, v: [25, 65, 80] };
    t.c.seedLevels(units, series);

    expect(t.c.levelsSnapshot()).toEqual([0.2, 0.8, 0, 1]);
    expect(t.c.session!.m.levels).toEqual(series);
    expect(readManifest(t.fs, 'rec1')!.levels).toEqual(series);
    expect(levelEmits).toBe(1);
    expect(stateEmits).toBe(1);

    await t.c.end();
    expect(readManifest(t.fs, 'rec1')!.levels).toEqual(series);
    expect(t.c.levelsSnapshot()).toEqual([]);
  });

  it('세션이 없어도 던지지 않고 고리를 채운다', () => {
    const t = setup();
    expect(() => t.c.seedLevels([0.3, 0.7], { stepMs: 10_000, v: [40] })).not.toThrow();
    expect(t.c.levelsSnapshot()).toEqual([0.3, 0.7]);
  });
});

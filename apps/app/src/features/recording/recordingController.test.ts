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
import { FakeRecorder, RecordingController, type RecEnv } from './recordingController';
import { readRecConsent, saveRecConsent, REC_CONSENT, REC_DATA_NOTE } from './recConsent';
import { END_MS, WARN_MS, type Manifest } from './recordingModel';

const T0 = Date.parse('2026-11-16T01:31:00Z');

function setup(
  opts: { foreground?: boolean; permission?: boolean; reject?: (rate: number) => boolean } = {},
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

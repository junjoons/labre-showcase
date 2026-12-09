import { describe, expect, it } from 'vitest';
import {
  HttpError,
  type RecordingApi,
  type RecordingCreate,
  type RecordingRow,
} from '../../data/recordings';
import { PART_BYTES, memoryBytes } from './chunks';
import {
  listStopped,
  manifestPath,
  memoryFs,
  parseManifest,
  readManifest,
  writeManifest,
} from './manifest';
import { FakeRecorder, RecordingController, type RecEnv } from './recordingController';
import type { Manifest } from './recordingModel';
import {
  RecordingUploader,
  buildCreate,
  defaultCourse,
  initialCourse,
  type UploadPort,
} from './upload';
import { saveRecConsent } from './recConsent';

const T0 = Date.parse('2026-11-16T01:30:00Z');
const RID = '<가림:uuid-11>';
const MB = 1024 * 1024;

function manifest(over: Partial<Manifest> = {}): Manifest {
  return {
    v: 1,
    id: RID,
    started_at: new Date(T0).toISOString(),
    ended_at: new Date(T0 + 4_000_000).toISOString(),
    settings: { sampleRate: 24000, bitRate: 48000, numberOfChannels: 1, extension: '.aac' },
    takes: [
      { file: 'ExpoAudio/recording-A.aac', offset_ms: 0, duration_ms: 3_000_000 },
      { file: 'ExpoAudio/recording-B.aac', offset_ms: 3_000_000, duration_ms: 1_000_000 },
    ],
    marks: [
      {
        take: 1,
        media_ms: 5_000.4,
        wall_ts: '2026-11-16T02:20:05.000Z',
        created_while: 'recording',
      },
    ],
    events: [
      { type: 'start', wall_ts: '2026-11-16T01:30:00.000Z', take: 0, media_ms: 0 },
      { type: 'stop', wall_ts: '2026-11-16T02:36:40.000Z', take: 1, media_ms: 1_000_000 },
    ],
    status: 'stopped',
    health_at: new Date(T0).toISOString(),
    consent: { version: 'v2-rec', agreed_at: '2026-11-16T01:29:00.000Z' },
    ...over,
  };
}

type Pending = {
  file: string;
  url: string;
  resolve: (s: number) => void;
  reject: (e: Error) => void;
};

function setup(opts: { sizes?: number[]; row?: Partial<RecordingRow> } = {}) {
  const fs = memoryFs();
  const bytes = memoryBytes();
  const sizes = opts.sizes ?? [13 * MB, 100];
  bytes.files.set('ExpoAudio/recording-A.aac', new Uint8Array(sizes[0]!).fill(1));
  bytes.files.set('ExpoAudio/recording-B.aac', new Uint8Array(sizes[1]!).fill(2));
  writeManifest(fs, manifest());

  const calls: string[] = [];
  const created: RecordingCreate[] = [];
  const stored = new Map<string, number>();
  const row: RecordingRow = {
    id: RID,
    courseName: null,
    startedAt: new Date(T0).toISOString(),
    endedAt: null,
    status: 'uploading',
    progress: 0,
    errorCode: null,
    ...opts.row,
  };
  const fail: Partial<Record<keyof RecordingApi, Error>> = {};
  const guard = (name: keyof RecordingApi) => {
    calls.push(name);
    const e = fail[name];
    if (e) throw e;
  };
  let exists = false;
  const api: RecordingApi = {
    getCourses: async () => (guard('getCourses'), ['회로이론']),
    createRecording: async (r) => {
      guard('createRecording');
      if (exists) throw new HttpError(409, 'exists');
      exists = true;
      created.push(r);
    },
    signRecordingUploads: async (id, parts) => {
      guard('signRecordingUploads');
      return parts.map((p) => ({
        ...p,
        url: `https://s/${id}/${p.take}-${p.seq}?token=${calls.length}`,
        headers: { apikey: 'anon' },
      }));
    },
    listRecordingParts: async () => (
      guard('listRecordingParts'),
      [...stored].map(([name, size]) => ({ name, size }))
    ),
    getRecordings: async () => (guard('getRecordings'), exists ? [{ ...row }] : []),
    restartRecordingUpload: async () => {
      guard('restartRecordingUpload');
      if (row.status !== 'failed') return false;
      Object.assign(row, { status: 'uploading', errorCode: null });
      return true;
    },
    setRecordingCourse: async (_id, course) => {
      guard('setRecordingCourse');
      row.courseName = course;
      return true;
    },
  };
  const pending: Pending[] = [];
  const put: UploadPort = {
    put: (file, url) =>
      new Promise<number>((resolve, reject) => pending.push({ file, url, resolve, reject })),
  };
  let now = T0 + 5_000_000;
  const u = new RecordingUploader({ fs, bytes, api, put, now: () => now });
  const saved = () => parseManifest(fs.read(manifestPath(RID)))!;
  /** 걸린 업로드를 status로 끝낸다(서버에도 남긴다). */
  const finish = async (i: number, status = 200) => {
    const p = pending[i]!;
    if (status < 300 || status === 409) stored.set(p.file.split('/').pop()!, bytes.size(p.file)!);
    p.resolve(status);
    await flush();
  };
  return {
    u,
    fs,
    bytes,
    api,
    calls,
    created,
    stored,
    row,
    fail,
    pending,
    finish,
    saved,
    go: (ms: number) => void (now += ms),
    setExists: (v: boolean) => void (exists = v),
  };
}

const flush = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

describe('끝난 녹음 올리기', () => {
  it('① 조각 파일 ② recording_create ③ 서명 한 번에 ④ 업로드 전부 걸기', async () => {
    const t = setup();
    await t.u.start(RID, '회로이론');
    const m = t.saved();
    // take 원본은 recordings/<id>/<id>-<take>.aac로 옮기고 manifest에는 상대 경로만
    expect(m.takes.map((k) => k.file)).toEqual([
      `recordings/${RID}/${RID}-0.aac`,
      `recordings/${RID}/${RID}-1.aac`,
    ]);
    expect(t.bytes.size(`recordings/${RID}/${RID}-0.aac`)).toBe(13 * MB);
    expect(t.bytes.size('ExpoAudio/recording-A.aac')).toBeNull();
    expect(m.upload!.parts!.map((p) => [p.take, p.seq, p.length])).toEqual([
      [0, 0, PART_BYTES],
      [0, 1, PART_BYTES],
      [0, 2, MB],
      [1, 0, 100],
    ]);
    expect(t.calls).toEqual(['createRecording', 'listRecordingParts', 'signRecordingUploads']);
    // 서명은 한 번의 요청 묶음, 업로드 작업은 조각 수만큼 모두 걸려 있다
    expect(t.pending.map((p) => p.file)).toEqual([
      `recordings/${RID}/parts/0-0.aac`,
      `recordings/${RID}/parts/0-1.aac`,
      `recordings/${RID}/parts/0-2.aac`,
      `recordings/${RID}/parts/1-0.aac`,
    ]);
    expect(t.u.progress(RID)).toEqual({ sent: 0, total: 4, active: 4 });

    const c = t.created[0]!;
    expect(Object.keys(c).sort()).toEqual([
      'bitrate',
      'consentVersion',
      'consentedAt',
      'courseName',
      'endedAt',
      'events',
      'id',
      'marks',
      'parts',
      'sampleRate',
      'startedAt',
      'takes',
    ]);
    expect('course' in c).toBe(false);
    expect('levels' in c).toBe(false);
    expect(c).toMatchObject({
      id: RID,
      courseName: '회로이론',
      sampleRate: 24000,
      bitrate: 48000,
      consentVersion: 'v2-rec',
      consentedAt: '2026-11-16T01:29:00.000Z',
      takes: [
        { take: 0, approx_ms: 3_000_000, bytes: 13 * MB },
        { take: 1, approx_ms: 1_000_000, bytes: 100 },
      ],
    });
    expect(c.parts).toEqual([
      { take: 0, seq: 0, bytes: PART_BYTES },
      { take: 0, seq: 1, bytes: PART_BYTES },
      { take: 0, seq: 2, bytes: MB },
      { take: 1, seq: 0, bytes: 100 },
    ]);
    // 표시는 (take, take 안 정수 ms)
    expect(c.marks).toEqual([{ take: 1, media_ms: 5000, wall_ts: '2026-11-16T02:20:05.000Z' }]);

    for (let i = 0; i < 4; i++) await t.finish(i);
    expect(t.u.progress(RID)).toEqual({ sent: 4, total: 4, active: 0 });
    expect(t.saved().upload!.sent).toHaveLength(4);
    // 앱은 '다 올렸다'를 서버에 알리지 않는다
    expect(
      t.calls.filter((x) => x !== 'listRecordingParts' && x !== 'signRecordingUploads'),
    ).toEqual(['createRecording']);
  });

  it('409(이미 있음)는 성공으로 본다: 업로드도, recording_create도', async () => {
    const t = setup();
    t.setExists(true);
    await t.u.start(RID, null);
    expect(t.saved().upload!.created).toBe(true);
    expect(t.saved().upload!.error).toBeNull();
    await t.finish(0, 409);
    expect(t.u.progress(RID).sent).toBe(1);
  });

  it('네트워크가 없으면 offline으로 남기고, 다시 열면 이어 간다', async () => {
    const t = setup();
    t.fail.createRecording = new TypeError('Network request failed');
    await t.u.start(RID, null);
    expect(t.saved().upload!.error).toBe('offline');
    expect(t.saved().upload!.created).toBe(false);
    expect(t.pending).toHaveLength(0);
    delete t.fail.createRecording;
    // 앱이 죽었다 다시 열림: 새 올리기 객체가 manifest에서 이어 간다
    const u2 = new RecordingUploader({ ...t.u.deps });
    await u2.resume(RID);
    expect(t.saved().upload!.error).toBeNull();
    expect(t.pending).toHaveLength(4);
  });

  it('업로드 작업이 네트워크로 실패하면 offline, 다음 이어 가기에 그 조각만 새 서명으로', async () => {
    const t = setup();
    await t.u.start(RID, null);
    await t.finish(0);
    await t.finish(1);
    await t.finish(2);
    t.pending[3]!.reject(new Error('The network connection was lost.'));
    await flush();
    expect(t.saved().upload!.error).toBe('offline');
    await t.u.resume(RID);
    expect(t.pending).toHaveLength(5);
    expect(t.pending[4]!.file).toBe(`recordings/${RID}/parts/1-0.aac`);
    await t.finish(4);
    expect(t.saved().upload!.error).toBeNull();
  });

  it('토큰 만료(401)면 auth로 멈추고 다시 로그인한 뒤 이어 간다', async () => {
    const t = setup();
    t.fail.createRecording = new HttpError(401, 'jwt expired');
    await t.u.start(RID, null);
    expect(t.saved().upload!.error).toBe('auth');
    delete t.fail.createRecording;
    await t.u.resume(RID);
    expect(t.saved().upload!.created).toBe(true);
    expect(t.pending).toHaveLength(4);
  });

  it('413이면 too_large로 멈추고 다시 서명하지 않는다', async () => {
    const t = setup();
    await t.u.start(RID, null);
    await t.finish(0, 413);
    expect(t.saved().upload!.error).toBe('too_large');
    const before = t.calls.length;
    await t.u.resume(RID);
    expect(t.calls.length).toBe(before);
  });

  it('403이면 forbidden, 같은 조각은 세 번까지만 다시 서명한다', async () => {
    const t = setup({ sizes: [100, 100] });
    await t.u.start(RID, null);
    await t.finish(0);
    await t.finish(1, 403);
    expect(t.saved().upload!.error).toBe('forbidden');
    await t.u.resume(RID);
    await t.finish(2, 403);
    await t.u.resume(RID);
    await t.finish(3, 403);
    await t.u.resume(RID);
    expect(t.pending).toHaveLength(4);
    // 사용자가 [다시 올리기]를 누르면 처음부터 다시 센다
    await t.u.retry(RID, null);
    expect(t.pending).toHaveLength(5);
  });

  it('다시 열면 Storage에 이미 있는 조각은 건너뛰고 없는 조각만 건다', async () => {
    const t = setup();
    await t.u.start(RID, null);
    await t.finish(0);
    await t.finish(2);
    // 앱 종료: 나머지 작업의 결과를 JS가 모른다
    const u2 = new RecordingUploader({ ...t.u.deps });
    t.stored.set('1-0.aac', 100); // 백그라운드 세션이 끝내 둔 조각
    t.stored.set('0-1.aac', 5); // 바이트가 다르면 없는 것으로 본다
    t.go(3 * 3600_000);
    await u2.resume(RID);
    expect(t.pending.slice(4).map((p) => p.file)).toEqual([`recordings/${RID}/parts/0-1.aac`]);
    expect(t.saved().upload!.signedAt).toBe(new Date(T0 + 5_000_000 + 3 * 3600_000).toISOString());
  });

  it('같은 실행에서 작업이 걸려 있는 조각은 다시 걸지 않는다', async () => {
    const t = setup();
    await t.u.start(RID, null);
    await t.u.resume(RID);
    expect(t.pending).toHaveLength(4);
  });

  it('서버가 받은 뒤(uploading을 지남) parts/를 지우고 take 원본은 남긴다', async () => {
    const t = setup({ sizes: [100, 100] });
    await t.u.start(RID, null);
    await t.finish(0);
    await t.finish(1);
    expect(t.bytes.size(`recordings/${RID}/parts/0-0.aac`)).toBe(100);
    t.row.status = 'transcribing';
    await t.u.resume(RID);
    expect(t.bytes.size(`recordings/${RID}/parts/0-0.aac`)).toBeNull();
    expect(t.bytes.size(`recordings/${RID}/${RID}-0.aac`)).toBe(100);
    expect(t.saved().upload!.cleaned).toBe(true);
  });

  it('upload_* 실패면 parts/를 남기고 [다시 올리기]는 restart RPC 뒤 모든 조각을 처음부터', async () => {
    const t = setup({ sizes: [100, 100] });
    await t.u.start(RID, null);
    await t.finish(0);
    await t.finish(1);
    Object.assign(t.row, { status: 'failed', errorCode: 'upload_mismatch' });
    await t.u.resume(RID);
    expect(t.bytes.size(`recordings/${RID}/parts/0-0.aac`)).toBe(100);
    await t.u.retry(RID, { ...t.row });
    expect(t.calls).toContain('restartRecordingUpload');
    // Storage에 같은 크기로 있어도 다시 올린다(처음부터)
    expect(t.pending.slice(2).map((p) => p.file)).toEqual([
      `recordings/${RID}/parts/0-0.aac`,
      `recordings/${RID}/parts/1-0.aac`,
    ]);
    expect(t.saved().upload!.sent).toEqual([]);
  });

  it('확인 중에 parts/를 지운 뒤 upload_mismatch가 나도 [다시 올리기]가 원본에서 조각을 다시 만든다', async () => {
    const t = setup({ sizes: [100, 100] });
    await t.u.start(RID, null);
    await t.finish(0);
    await t.finish(1);
    t.row.status = 'verifying';
    await t.u.resume(RID);
    expect(t.bytes.size(`recordings/${RID}/parts/0-0.aac`)).toBeNull();
    Object.assign(t.row, { status: 'failed', errorCode: 'upload_mismatch' });
    await t.u.retry(RID, { ...t.row });
    expect(t.bytes.size(`recordings/${RID}/parts/0-0.aac`)).toBe(100);
    expect(t.pending).toHaveLength(4);
    expect(t.saved().upload!.cleaned).toBe(false);
  });

  it('조각 파일이 지워졌으면 다시 만든다', async () => {
    const t = setup({ sizes: [100, 100] });
    await t.u.start(RID, null);
    t.bytes.remove(`recordings/${RID}/parts`);
    t.pending.length = 0;
    const u2 = new RecordingUploader({ ...t.u.deps });
    await u2.resume(RID);
    expect(t.bytes.size(`recordings/${RID}/parts/1-0.aac`)).toBe(100);
  });

  it('take 원본이 없으면 missing_file', async () => {
    const t = setup();
    t.bytes.remove('ExpoAudio/recording-B.aac');
    await t.u.start(RID, null);
    expect(t.saved().upload!.error).toBe('missing_file');
    expect(t.calls).toEqual([]);
  });

  it('과목을 고르면 manifest에 남기고, 행이 있으면 recording_set_course', async () => {
    const t = setup();
    await t.u.start(RID, null);
    await t.u.setCourse(RID, '전자기학');
    expect(t.saved().upload!.course).toBe('전자기학');
    expect(t.row.courseName).toBe('전자기학');
    await t.u.setCourse(RID, null);
    expect(t.row.courseName).toBeNull();
  });
});

describe('recording_create 모양', () => {
  it('빈 take는 빼고 번호를 다시 매기며, 그 take의 표시·사건도 뺀다', () => {
    const m = manifest({
      takes: [
        { file: 'a', offset_ms: 0, duration_ms: 10 },
        { file: 'b', offset_ms: 10, duration_ms: 0 },
        { file: 'c', offset_ms: 10, duration_ms: 20 },
      ],
      marks: [
        { take: 1, media_ms: 0, wall_ts: 'x', created_while: 'recording' },
        { take: 2, media_ms: 3, wall_ts: 'y', created_while: 'paused' },
      ],
      events: [
        { type: 'new_take', wall_ts: 'w1', take: 1, media_ms: 0 },
        { type: 'new_take', wall_ts: 'w2', take: 2, media_ms: 0 },
      ],
    });
    const c = buildCreate(m, [50, 0, 70], null)!;
    expect(c.takes).toEqual([
      { take: 0, approx_ms: 10, bytes: 50 },
      { take: 1, approx_ms: 20, bytes: 70 },
    ]);
    expect(c.parts).toEqual([
      { take: 0, seq: 0, bytes: 50 },
      { take: 1, seq: 0, bytes: 70 },
    ]);
    expect(c.marks).toEqual([{ take: 1, media_ms: 3, wall_ts: 'y' }]);
    expect(c.events).toEqual([{ type: 'new_take', wall_ts: 'w2', take: 1, media_ms: 0 }]);
  });

  it('사건은 서버 한도(200개, 16KB) 안으로 자르고 동의가 없으면 만들지 않는다', () => {
    const many = Array.from({ length: 300 }, (_, i) => ({
      type: 'resume_after_system' as const,
      wall_ts: '2026-11-16T01:30:00.000Z',
      take: 0,
      media_ms: 1_000_000 + i,
    }));
    const c = buildCreate(manifest({ events: many }), [10, 10], null)!;
    expect(c.events.length).toBeLessThanOrEqual(200);
    expect(JSON.stringify(c.events).length).toBeLessThanOrEqual(16_000);
    expect(buildCreate(manifest({ consent: null }), [10, 10], null)).toBeNull();
  });

  it('지금 판으로 동의하면 서버에 consent_version v3-rec를 싣는다', () => {
    const data: Record<string, unknown> = {};
    const consent = saveRecConsent(
      { get: (k) => data[k], set: (v) => void Object.assign(data, v) },
      T0,
    );
    const c = buildCreate(manifest({ consent }), [10, 10], null)!;
    expect(c.consentVersion).toBe('v3-rec');
    expect(c.consentedAt).toBe(new Date(T0).toISOString());
  });

  it('manifest에 course·levels가 있어도 createRecording 요청 본문 키는 이 카드 전과 같다', () => {
    const m = manifest({
      course: '전자기학',
      levels: { stepMs: 10000, v: [20, 60] },
    });
    const c = buildCreate(m, [10, 10], '전자기학')!;
    expect(Object.keys(c).sort()).toEqual([
      'bitrate',
      'consentVersion',
      'consentedAt',
      'courseName',
      'endedAt',
      'events',
      'id',
      'marks',
      'parts',
      'sampleRate',
      'startedAt',
      'takes',
    ]);
    expect('course' in c).toBe(false);
    expect('levels' in c).toBe(false);
    expect(c.courseName).toBe('전자기학');
  });
});

describe('과목 기본값', () => {
  const at = (d: number, h: number, mi: number) => new Date(2026, 10, d, h, mi).toISOString();
  it('같은 요일·비슷한 시각(90분 안)에 지난번 고른 과목', () => {
    const history = [
      { course: '회로이론', started_at: at(2, 10, 30) }, // 월
      { course: '전자기학', started_at: at(9, 13, 0) }, // 월 오후
      { course: '물리', started_at: at(10, 10, 30) }, // 화
      { course: null, started_at: at(9, 10, 40) },
    ];
    expect(defaultCourse(history, at(16, 10, 35))).toBe('회로이론');
    expect(defaultCourse(history, at(16, 13, 20))).toBe('전자기학');
    expect(defaultCourse(history, at(16, 17, 0))).toBeNull();
    expect(defaultCourse([], at(16, 10, 35))).toBeNull();
  });

  it('여럿이면 가장 최근 것', () => {
    const h = [
      { course: '옛 과목', started_at: at(2, 10, 30) },
      { course: '새 과목', started_at: at(9, 10, 0) },
    ];
    expect(defaultCourse(h, at(16, 10, 30))).toBe('새 과목');
  });

  it('initialCourse: m.course가 있으면 그대로(기록에 없는 이름 포함), 없으면 history로 추정', () => {
    const history = [
      { course: '회로이론', started_at: at(9, 10, 30) }, // 같은 요일·시각
    ];
    const started_at = at(16, 10, 35);

    // m.course가 있으면 history보다 우선
    expect(initialCourse(manifest({ started_at, course: '전자기학' }), history)).toBe('전자기학');
    // 기록에 없는 새 과목 이름이어도 그대로
    expect(initialCourse(manifest({ started_at, course: '처음 듣는 특강' }), history)).toBe(
      '처음 듣는 특강',
    );
    // m.course가 없으면(옛 manifest 포함) defaultCourse로 추정
    const oldManifest = manifest({ started_at });
    expect('course' in oldManifest).toBe(false);
    expect(initialCourse(oldManifest, history)).toBe('회로이론');
    expect(initialCourse(oldManifest, [])).toBeNull();
  });
});

describe('녹음 중 고른 과목으로 올리기 시작', () => {
  const at = (d: number, h: number, mi: number) => new Date(2026, 10, d, h, mi).getTime();

  function setupEndToUpload() {
    const fs = memoryFs();
    const bytes = memoryBytes();
    let now = at(16, 10, 35);
    const clock = { now: () => now, go: (ms: number) => void (now += ms) };
    const env: RecEnv = {
      requestPermission: async () => true,
      setRecordingMode: async () => {},
      freeBytes: () => 5e9,
      notify: () => {},
      isForeground: () => true,
    };
    let n = 0;
    const ctrl = new RecordingController({
      createRecorder: () =>
        new FakeRecorder(clock.now, {
          name: () => `rec-file-${++n}`,
          onStop: (file) => void bytes.files.set(file, new Uint8Array(256).fill(7)),
        }),
      env,
      fs,
      now: clock.now,
      newId: () => `rec-id-${n + 1}`,
    });

    // 같은 요일·비슷한 시각의 지난 녹음(추정 기준: '회로이론')
    writeManifest(
      fs,
      manifest({
        id: 'prev-1',
        started_at: new Date(at(9, 10, 30)).toISOString(),
        status: 'stopped',
        upload: {
          course: '회로이론',
          takeBytes: [100],
          parts: [{ take: 0, seq: 0, offset: 0, length: 100 }],
          created: true,
          sent: ['0-0'],
          signedAt: null,
          error: null,
          cleaned: true,
        },
      }),
    );

    const created: RecordingCreate[] = [];
    const api: RecordingApi = {
      getCourses: async () => ['회로이론', '전자기학'],
      createRecording: async (r) => void created.push(r),
      signRecordingUploads: async (id, parts) =>
        parts.map((p) => ({
          ...p,
          url: `https://s/${id}/${p.take}-${p.seq}`,
          headers: { apikey: 'anon' },
        })),
      listRecordingParts: async () => [],
      getRecordings: async () => [],
      restartRecordingUpload: async () => false,
      setRecordingCourse: async () => true,
    };
    const put: UploadPort = { put: async () => 200 };
    const uploader = new RecordingUploader({ fs, bytes, api, put, now: clock.now });

    const startUploadLikeContext = async (id: string) => {
      const m = readManifest(fs, id)!;
      const history = listStopped(fs).map((h) => ({
        course: h.upload?.course ?? null,
        started_at: h.started_at,
      }));
      await uploader.start(m.id, initialCourse(m, history));
    };

    return { ctrl, fs, uploader, created, clock, startUploadLikeContext };
  }

  it('과목을 고른 채 끝내면 RecordingUploader 상태 upload.course가 그 이름이다', async () => {
    const t = setupEndToUpload();
    const consent = { version: 'v3-rec', agreed_at: new Date(t.clock.now()).toISOString() };
    expect(await t.ctrl.start(consent)).toBe('ok');
    t.ctrl.setCourse('전자기학');
    t.clock.go(10_000);
    const saved = await t.ctrl.end();
    expect(saved).not.toBeNull();

    await t.startUploadLikeContext(saved!.id);

    const m = readManifest(t.fs, saved!.id)!;
    expect(m.course).toBe('전자기학');
    expect(m.upload!.course).toBe('전자기학');
    expect(t.created[0]!.courseName).toBe('전자기학');
    expect('course' in t.created[0]!).toBe(false);
    expect('levels' in t.created[0]!).toBe(false);
  });

  it('고르지 않고 끝내면 지금과 똑같이 같은 요일·시각 추정 결과로 시작한다', async () => {
    const t = setupEndToUpload();
    const consent = { version: 'v3-rec', agreed_at: new Date(t.clock.now()).toISOString() };
    expect(await t.ctrl.start(consent)).toBe('ok');
    t.clock.go(10_000);
    const saved = await t.ctrl.end();
    expect(saved).not.toBeNull();

    await t.startUploadLikeContext(saved!.id);

    const m = readManifest(t.fs, saved!.id)!;
    expect('course' in m).toBe(false);
    expect(m.upload!.course).toBe('회로이론');
    expect(t.created[0]!.courseName).toBe('회로이론');
  });
});

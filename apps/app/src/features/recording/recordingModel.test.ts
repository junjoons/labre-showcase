import { describe, expect, it } from 'vitest';
import { memoryFs, parseManifest, readManifest, writeManifest } from './manifest';
import {
  END_MS,
  REC_SETTINGS,
  WARN_MS,
  barRatio,
  displayMs,
  formatLength,
  formatTimer,
  interruptedText,
  inputLabel,
  isRecording,
  limitOf,
  newRecordingId,
  lowSpace,
  pickBuiltInInput,
  recover,
  reduce,
  totalMs,
  type Manifest,
  type RecAction,
  type Session,
} from './recordingModel';

const T0 = Date.parse('2026-11-16T01:31:00Z');
const S = REC_SETTINGS;
const start: RecAction = {
  type: 'start',
  id: 'r1',
  wall: T0,
  settings: S,
  file: 'ExpoAudio/r1-1.aac',
  consent: null,
};
const run = (actions: RecAction[], s: Session = null) => actions.reduce(reduce, s);

describe('녹음 시각은 녹음기 durationMillis', () => {
  it('시작하면 0ms, 상태 확인 값으로 조각 길이가 늘고 뒤로 가지 않는다', () => {
    let s = run([start]);
    expect(isRecording(s)).toBe(true);
    expect(totalMs(s!.m)).toBe(0);
    s = run(
      [{ type: 'status', wall: T0 + 5000, takeMs: 4900, isRecording: true, fileSize: 100 }],
      s,
    );
    expect(totalMs(s!.m)).toBe(4900);
    s = run(
      [{ type: 'status', wall: T0 + 6000, takeMs: 4000, isRecording: true, fileSize: 200 }],
      s,
    );
    expect(totalMs(s!.m)).toBe(4900);
  });

  it('방금 표시는 탭한 순간의 durationMillis와 달력 시각을 남기고, 일시정지 중이면 정지 직전 값이다', () => {
    const s = run([
      start,
      { type: 'mark', wall: T0 + 10_000, takeMs: 9_800 },
      { type: 'pause', wall: T0 + 20_000, takeMs: 19_500 },
      // 일시정지 중에는 달력 시각만 가고 녹음기 값은 그대로다
      { type: 'mark', wall: T0 + 60_000, takeMs: 19_500 },
    ]);
    expect(s!.m.marks).toEqual([
      {
        take: 0,
        media_ms: 9_800,
        wall_ts: new Date(T0 + 10_000).toISOString(),
        created_while: 'recording',
      },
      {
        take: 0,
        media_ms: 19_500,
        wall_ts: new Date(T0 + 60_000).toISOString(),
        created_while: 'paused',
      },
    ]);
  });

  it('사용자가 멈추지 않았는데 녹음기가 멈추면 system_pause, 다시 녹음하면 resume_after_system', () => {
    let s = run([
      start,
      { type: 'status', wall: T0 + 1000, takeMs: 1000, isRecording: false, fileSize: 10 },
    ]);
    expect(s!.phase).toBe('system_paused');
    s = run([{ type: 'resume', wall: T0 + 9000, takeMs: 1000 }], s);
    expect(s!.phase).toBe('recording');
    expect(s!.m.events.map((e) => e.type)).toEqual([
      'start',
      'system_pause',
      'resume_after_system',
    ]);
  });

  it('사용자 일시정지 중에는 녹음기가 멈춰 있어도 system_pause가 아니다', () => {
    const s = run([
      start,
      { type: 'pause', wall: T0 + 1000, takeMs: 1000 },
      { type: 'status', wall: T0 + 2000, takeMs: 1000, isRecording: false, fileSize: 10 },
    ]);
    expect(s!.phase).toBe('paused');
    expect(s!.m.events.map((e) => e.type)).toEqual(['start', 'pause']);
  });

  it('파일 크기가 30초 넘게 안 늘면 file_stalled 한 번', () => {
    const st = (sec: number, size: number): RecAction => ({
      type: 'status',
      wall: T0 + sec * 1000,
      takeMs: sec * 1000,
      isRecording: true,
      fileSize: size,
    });
    const s = run([start, st(10, 500), st(30, 500), st(41, 500), st(51, 500)]);
    expect(s!.m.events.filter((e) => e.type === 'file_stalled')).toHaveLength(1);
    expect(run([st(60, 900)], s)!.stalled).toBe(false);
  });

  it('새 조각의 표시·사건은 (take, take 안 시각)이고 화면 시각만 앞 조각 길이를 더한다', () => {
    const s = run([
      start,
      { type: 'status', wall: T0 + 60_000, takeMs: 60_000, isRecording: true, fileSize: 1 },
      { type: 'new_take', wall: T0 + 70_000, file: 'ExpoAudio/r1-2.aac' },
      { type: 'mark', wall: T0 + 75_000, takeMs: 5_000 },
    ]);
    expect(s!.m.takes).toEqual([
      { file: 'ExpoAudio/r1-1.aac', offset_ms: 0, duration_ms: 60_000 },
      { file: 'ExpoAudio/r1-2.aac', offset_ms: 60_000, duration_ms: 5_000 },
    ]);
    expect(s!.m.marks[0]).toMatchObject({ take: 1, media_ms: 5_000 });
    expect(displayMs(s!.m, s!.m.marks[0]!)).toBe(65_000);
    expect(s!.m.events.at(-1)).toEqual({
      type: 'new_take',
      wall_ts: new Date(T0 + 70_000).toISOString(),
      take: 1,
      media_ms: 0,
    });
  });

  it('같은 사건 순서를 넣으면 같은 결과', () => {
    const acts: RecAction[] = [
      start,
      { type: 'mark', wall: T0 + 1, takeMs: 1 },
      { type: 'pause', wall: T0 + 2, takeMs: 2 },
      { type: 'resume', wall: T0 + 3, takeMs: 2 },
      { type: 'stop', wall: T0 + 4, takeMs: 3 },
    ];
    expect(run(acts)).toEqual(run(acts));
    expect(run(acts)!.m.status).toBe('stopped');
    expect(run(acts)!.m.ended_at).toBe(new Date(T0 + 4).toISOString());
    expect(isRecording(run(acts))).toBe(false);
  });

  it('끝난 녹음에는 더 이상 사건이 붙지 않는다', () => {
    const s = run([start, { type: 'stop', wall: T0 + 4, takeMs: 3 }]);
    expect(run([{ type: 'mark', wall: T0 + 5, takeMs: 9 }], s)).toBe(s);
  });
});

describe('끊긴 녹음 되살리기', () => {
  it('recording이던 manifest는 recovered 사건과 상태를 한 번만 붙인다', () => {
    const s = run([
      start,
      { type: 'status', wall: T0 + 300_000, takeMs: 300_000, isRecording: true, fileSize: 9 },
    ]);
    const r = recover(s!.m, T0 + 900_000);
    expect(r.phase).toBe('interrupted');
    expect(r.m.status).toBe('recovered');
    expect(r.m.events.at(-1)).toMatchObject({ type: 'recovered', take: 0, media_ms: 300_000 });
    expect(recover(r.m, T0 + 999_000).m.events).toHaveLength(r.m.events.length);
    expect(interruptedText(r.m)).toBe('지난 녹음이 중간에 끊겼어요 · 약 5분까지 저장됐어요');
  });

  it('끊긴 상태에서는 상태 확인·표시가 아무 일도 하지 않고 끝내기는 stopped', () => {
    const r = recover(run([start])!.m, T0 + 1000);
    expect(reduce(r, { type: 'mark', wall: T0 + 2000, takeMs: 5 })).toBe(r);
    expect(
      reduce(r, { type: 'status', wall: T0 + 2000, takeMs: 5, isRecording: true, fileSize: 1 }),
    ).toBe(r);
    expect(reduce(r, { type: 'stop', wall: T0 + 3000, takeMs: 0 })!.m.status).toBe('stopped');
  });
});

describe('한도와 설정', () => {
  it('3시간 30분 안내, 3시간 55분 끝', () => {
    expect(limitOf(WARN_MS - 1)).toBe('ok');
    expect(limitOf(WARN_MS)).toBe('warn');
    expect(limitOf(END_MS)).toBe('end');
  });

  it('설정은 AAC-LC 모노 24kHz·48kbps .aac 하나로 고정(자동으로 내리지 않는다)', () => {
    expect(REC_SETTINGS).toEqual({
      sampleRate: 24000,
      bitRate: 48000,
      numberOfChannels: 1,
      extension: '.aac',
    });
  });

  it('블루투스 HFP 입력이면 내장 마이크를 고른다', () => {
    const builtIn = { name: 'iPhone 마이크', type: 'MicrophoneBuiltIn', uid: 'b' };
    const pods = { name: 'AirPods', type: 'BluetoothHFP', uid: 'p' };
    expect(pickBuiltInInput([builtIn, pods], pods)).toBe('b');
    expect(pickBuiltInInput([builtIn, pods], builtIn)).toBeNull();
    expect(inputLabel(builtIn)).toBe('iPhone 마이크');
    expect(inputLabel(pods)).toBe('AirPods');
  });

  it('남은 공간 1GB 아래면 경고, 모르면 경고하지 않는다', () => {
    expect(lowSpace(900_000_000)).toBe(true);
    expect(lowSpace(2_000_000_000)).toBe(false);
    expect(lowSpace(null)).toBe(false);
  });
});

describe('녹음 id', () => {
  it('소문자 uuid v4(서버 Storage 경로 정규식과 같은 꼴)', () => {
    const re = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    expect(newRecordingId()).toMatch(re);
    expect(newRecordingId(() => new Uint8Array(16).fill(255))).toBe(
      'ffffffff-ffff-4fff-bfff-ffffffffffff',
    );
    expect(newRecordingId()).not.toBe(newRecordingId());
  });
});

describe('화면 글', () => {
  it('타이머는 41:12, 한 시간을 넘으면 시 단위를 붙인다', () => {
    expect(formatTimer(41 * 60 + 12)).toBe('41:12');
    expect(formatTimer(0)).toBe('00:00');
    expect(formatTimer(3600 + 5)).toBe('1:00:05');
  });

  it('길이는 시간·분', () => {
    expect(formatLength(75 * 60_000)).toBe('1시간 15분');
    expect(formatLength(12 * 60_000 + 59_000)).toBe('12분');
    expect(formatLength(30_000)).toBe('1분 안쪽');
    expect(formatLength(120 * 60_000)).toBe('2시간');
  });

  it('막대: 일시정지 15%, metering이 있으면 그 값, reduced motion 50%, 아니면 애니메이션', () => {
    expect(barRatio({ paused: true, reduceMotion: false, metering: -10 })).toBe(0.15);
    expect(barRatio({ paused: false, reduceMotion: false, metering: -30 })).toBe(0.5);
    expect(barRatio({ paused: false, reduceMotion: false, metering: -90 })).toBe(0.1);
    expect(barRatio({ paused: false, reduceMotion: true })).toBe(0.5);
    expect(barRatio({ paused: false, reduceMotion: false })).toBeNull();
  });
});

describe('manifest levels 호환성', () => {
  const legacyManifest = (): Manifest => ({
    v: 1,
    id: 'r-legacy',
    started_at: new Date(T0).toISOString(),
    settings: S,
    takes: [{ file: 'ExpoAudio/r-legacy-1.aac', offset_ms: 0, duration_ms: 30_000 }],
    marks: [],
    events: [{ type: 'start', wall_ts: new Date(T0).toISOString(), take: 0, media_ms: 0 }],
    status: 'stopped',
    health_at: new Date(T0 + 30_000).toISOString(),
    consent: null,
    ended_at: new Date(T0 + 30_000).toISOString(),
  });

  it('levels 칸이 없는 옛 manifest JSON은 그대로 읽히고 결과에 levels 키가 생기지 않는다', () => {
    const fs = memoryFs();
    const old = legacyManifest();
    writeManifest(fs, old);
    const parsed = readManifest(fs, old.id)!;
    expect(parsed).toEqual(old);
    expect('levels' in parsed).toBe(false);
  });

  it('levels가 있는 manifest는 writeManifest/parseManifest 왕복에서 그대로 유지된다', () => {
    const fs = memoryFs();
    const withLevels: Manifest = {
      ...legacyManifest(),
      id: 'r-levels',
      levels: { stepMs: 10000, v: [15, null, 72] },
    };
    writeManifest(fs, withLevels);
    const parsed = readManifest(fs, withLevels.id)!;
    expect(parsed).toEqual(withLevels);
    expect(parsed.levels).toEqual({ stepMs: 10000, v: [15, null, 72] });
  });

  it('levels가 엉터리여도 manifest 전체를 버리지 않고 levels만 뺀다', () => {
    const base = legacyManifest();
    const badText = JSON.stringify({ ...base, levels: { stepMs: 5000, v: [10] } });
    const parsed = parseManifest(badText)!;
    expect(parsed).not.toBeNull();
    expect(parsed.id).toBe(base.id);
    expect('levels' in parsed).toBe(false);

    const badType = parseManifest(JSON.stringify({ ...base, levels: 'broken' }))!;
    expect(badType).not.toBeNull();
    expect('levels' in badType).toBe(false);

    // 모양은 맞고 원소가 섞여 있으면 정리해서 읽는다
    const dirty = parseManifest(
      JSON.stringify({ ...base, levels: { stepMs: 10000, v: [-5, 42.6, 'bad', null, 150] } }),
    )!;
    expect(dirty.levels).toEqual({ stepMs: 10000, v: [0, 43, null, null, 100] });
  });
});

describe('녹음 중 과목 고르기(reduce course)', () => {
  it('녹음 중·일시정지·system_paused·끊김에서 정해지고 다른 칸·phase는 안 바뀐다', () => {
    const rec = run([start])!;
    const s1 = reduce(rec, { type: 'course', name: '  회로이론  ' })!;
    expect(s1.phase).toBe('recording');
    expect(s1.m.course).toBe('회로이론');
    expect(s1.m.events).toEqual(rec.m.events);
    expect(s1.fileSize).toBe(rec.fileSize);

    const paused = reduce(s1, { type: 'pause', wall: T0 + 1000, takeMs: 1000 })!;
    const s2 = reduce(paused, { type: 'course', name: '전자기학' })!;
    expect(s2.phase).toBe('paused');
    expect(s2.m.course).toBe('전자기학');

    const sysPaused = reduce(rec, {
      type: 'status',
      wall: T0 + 1000,
      takeMs: 1000,
      isRecording: false,
      fileSize: 10,
    })!;
    expect(sysPaused.phase).toBe('system_paused');
    const s3 = reduce(sysPaused, { type: 'course', name: '신호및시스템' })!;
    expect(s3.phase).toBe('system_paused');
    expect(s3.m.course).toBe('신호및시스템');

    const interrupted = recover(rec.m, T0 + 5000);
    expect(interrupted.phase).toBe('interrupted');
    const s4 = reduce(interrupted, { type: 'course', name: '선형대수' })!;
    expect(s4.phase).toBe('interrupted');
    expect(s4.m.course).toBe('선형대수');
  });

  it('세션이 없거나 stopped 세션은 안 바뀐다', () => {
    expect(reduce(null, { type: 'course', name: '회로이론' })).toBeNull();
    const stopped = run([
      start,
      { type: 'course', name: '회로이론' },
      { type: 'stop', wall: T0 + 4000, takeMs: 4000 },
    ])!;
    expect(stopped.phase).toBe('stopped');
    expect(stopped.m.course).toBe('회로이론');
    expect(reduce(stopped, { type: 'course', name: '전자기학' })).toBe(stopped);
    expect(reduce(stopped, { type: 'course', name: null })).toBe(stopped);
  });

  it('이름 trim, 200자 이하 허용·200자 초과 무시, null·빈 글·과목 없음이면 칸을 지운다', () => {
    let s = run([start])!;
    const exact200 = '가'.repeat(200);
    s = reduce(s, { type: 'course', name: `  ${exact200}  ` })!;
    expect(s.m.course).toBe(exact200);

    // 200자 초과는 무시(기존 값 유지)
    const over200 = '나'.repeat(201);
    expect(reduce(s, { type: 'course', name: over200 })).toBe(s);
    expect(s.m.course).toBe(exact200);

    // 없는 상태에서 200자 초과도 무시
    const fresh = run([start])!;
    expect(reduce(fresh, { type: 'course', name: over200 })).toBe(fresh);
    expect('course' in fresh.m).toBe(false);

    // '과목 없음' 지움
    s = reduce(s, { type: 'course', name: '과목 없음' })!;
    expect('course' in s.m).toBe(false);

    // 빈 글·공백·null 지움
    s = reduce(s, { type: 'course', name: '물리학' })!;
    expect(s.m.course).toBe('물리학');
    s = reduce(s, { type: 'course', name: '   ' })!;
    expect('course' in s.m).toBe(false);

    s = reduce(s, { type: 'course', name: '화학' })!;
    s = reduce(s, { type: 'course', name: '' })!;
    expect('course' in s.m).toBe(false);

    s = reduce(s, { type: 'course', name: '생물' })!;
    s = reduce(s, { type: 'course', name: null })!;
    expect('course' in s.m).toBe(false);
  });
});

describe('manifest course 호환성', () => {
  const legacyManifest = (): Manifest => ({
    v: 1,
    id: 'r-legacy-course',
    started_at: new Date(T0).toISOString(),
    settings: S,
    takes: [{ file: 'ExpoAudio/r-legacy-course-1.aac', offset_ms: 0, duration_ms: 30_000 }],
    marks: [],
    events: [{ type: 'start', wall_ts: new Date(T0).toISOString(), take: 0, media_ms: 0 }],
    status: 'stopped',
    health_at: new Date(T0 + 30_000).toISOString(),
    consent: null,
    ended_at: new Date(T0 + 30_000).toISOString(),
  });

  it('course 칸이 없는 옛 manifest는 그대로 읽히고 결과에 course 키가 생기지 않는다', () => {
    const fs = memoryFs();
    const old = legacyManifest();
    writeManifest(fs, old);
    const parsed = readManifest(fs, old.id)!;
    expect(parsed).toEqual(old);
    expect('course' in parsed).toBe(false);
  });

  it('course가 문자열이 아니거나 trim하면 비면 그 칸만 빼고 manifest는 살린다', () => {
    const base = legacyManifest();
    for (const bad of [123, null, {}, [], true, '', '   ']) {
      const parsed = parseManifest(JSON.stringify({ ...base, course: bad }))!;
      expect(parsed).not.toBeNull();
      expect(parsed.id).toBe(base.id);
      expect('course' in parsed).toBe(false);
    }

    const padded = parseManifest(JSON.stringify({ ...base, course: '  회로이론  ' }))!;
    expect(padded.course).toBe('회로이론');
  });
});

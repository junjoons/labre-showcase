// 시안 B+ 녹음 화면 QA 고정 장면 데이터(D-559). React·RN을 모르는 순수 모듈이라 vitest로 시험한다.
// QA 빌드(EXPO_PUBLIC_QA=1)에서만 qaRecordScene.ts가 가져다 쓰므로 일반 번들에는 들어가지 않는다.
import {
  MOCK_DONE_ID,
  MOCK_FAIL_ID,
  MOCK_PHYSICS_ID,
  MOCK_PROGRESS_ID,
} from '../../data/mockLecture';
import { LEVEL_STEP_MS } from './levelSeries';
import { REC_CONSENT } from './recConsent';
import { LEVEL_SAMPLE_MS } from './recordingController';
import {
  REC_SETTINGS,
  type InputInfo,
  type LevelSeries,
  type Manifest,
  type Mark,
  type UploadState,
} from './recordingModel';
import { takeFile } from './upload';

const MIN = 60_000;

export const BP_RECORD_SCENES = [
  'bp-idle',
  'bp-idle-nocourse',
  'bp-empty',
  'bp-recording',
  'bp-recording-nocourse',
  'bp-paused',
  'bp-done',
  'bp-done-nocourse',
] as const;

export type BpRecordScene = (typeof BP_RECORD_SCENES)[number];

export function isBpRecordScene(scene: unknown): scene is BpRecordScene {
  return typeof scene === 'string' && (BP_RECORD_SCENES as readonly string[]).includes(scene);
}

/** `-qaLive 1`을 읽는다. 1일 때만 정지 파형 대신 FakeRecorder meter 곡선으로 흐른다. */
export function readQaLive(get: (key: string) => unknown): boolean {
  return String(get('qaLive')) === '1';
}

/** 시안 B+ QA 장면용 고정 UUID(기기 manifest 전용, 서버 행 없음). */
export const BP_IDLE_NOCOURSE_ID = '<가림:uuid-18>';
export const BP_LIVE_ID = '<가림:uuid-19>';
export const BP_DONE_ID = '<가림:uuid-20>';

/** 정지 파형에 미리 채울 고리 표본 수(41개 초과, LevelRing 기본 용량 96 이하). */
export const BP_RING_BARS = 64;

const BP_LIVE_ELAPSED_MS = (41 * 60 + 15) * 1000;
const BP_LIVE_MARKS_MS: readonly number[] = [
  (12 * 60 + 5) * 1000,
  (38 * 60 + 5) * 1000,
  (41 * 60 + 11) * 1000,
];
const BP_IDLE_MARKS_MS: readonly number[] = [(18 * 60 + 30) * 1000, (52 * 60 + 10) * 1000];
const BP_MIC_INPUT: InputInfo = {
  name: 'iPhone 마이크',
  type: 'MicrophoneBuiltIn',
  uid: 'b',
};

export type BpLiveConfig = {
  id: string;
  startedAtMs: number;
  elapsedMs: number;
  marksMs: readonly number[];
  course: string | null;
  paused: boolean;
  input: InputInfo;
  ringUnits: readonly number[];
  levels: LevelSeries;
};

export type BpSceneSpec = {
  scene: BpRecordScene;
  manifests: Manifest[];
  live: BpLiveConfig | null;
  /** createRecording을 500으로 거절할 녹음 id. */
  failIds: readonly string[];
  /** 업로드 응답을 기다리며 멈춰 둘 녹음 id(기존 uploading 방식). */
  stallIds: readonly string[];
};

/** 문자열을 32비트 부호 없는 정수 시드로 바꾼다(FNV-1a). */
function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** (seed, index) → [0, 1) 결정적 의사난수(splitmix32). */
function hashUnit(seed: number, index: number): number {
  let x = (seed + Math.imul(index | 0, 0x9e3779b9)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return x / 4294967296;
}

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

/** 125ms 한 칸의 결정적 말소리 세기(0~1). 구절 리듬과 짧은 숨 고르기를 흉내 낸다. */
function speechFrameUnit(seed: number, step: number): number {
  const s = Math.max(0, Math.floor(step));
  const phrase = Math.floor(s / 28);
  const pos = s % 28;
  const phraseEnergy = hashUnit(seed ^ 0x51a719, phrase);
  const fine = hashUnit(seed, s);
  // 구절 끝 숨 고르기나 짧은 침묵 구간
  if (pos >= 23 || phraseEnergy < 0.14) {
    return clamp(0.08 + 0.12 * fine, 0, 1);
  }
  const syllable = 0.55 + 0.45 * Math.sin(s * 1.35 + phraseEnergy * Math.PI * 2);
  const accent = phraseEnergy > 0.78 ? 0.14 : 0;
  return clamp(0.22 + syllable * (0.42 + 0.24 * fine) + accent, 0, 1);
}

/** 결정적 10초 평균 시계열(LevelSeries). 같은 id·길이면 늘 같은 값을 돌려준다. */
export function bpSpeechSeries(id: string, durationMs: number): LevelSeries {
  const seed = hashSeed(id);
  const count = Math.max(1, Math.ceil(Math.max(0, durationMs) / LEVEL_STEP_MS));
  const v: number[] = new Array<number>(count);
  for (let i = 0; i < count; i++) {
    const block = Math.floor(i / 12);
    const blockTone = hashUnit(seed ^ 0x3c6ef372, block);
    const r = hashUnit(seed ^ 0x9e3779b1, i);
    const wave = 0.5 + 0.5 * Math.sin(i * 0.65 + blockTone * Math.PI * 2);
    let level: number;
    if (r < 0.14) {
      // 짧은 침묵·판서 구간
      level = 10 + Math.round(r * 90);
    } else if (r > 0.86) {
      // 강조 발화 구간
      level = 74 + Math.round(((r - 0.86) / 0.14) * 22);
    } else {
      level = Math.round(30 + (0.45 * wave + 0.55 * r) * 44 + blockTone * 10);
    }
    v[i] = clamp(level, 0, 100);
  }
  return { stepMs: LEVEL_STEP_MS, v };
}

/** 실시간 파형 고리용 결정적 말소리 표본(0~1, 오래된 것부터). */
export function bpSpeechRing(
  id: string,
  count: number = BP_RING_BARS,
  endMs: number = BP_LIVE_ELAPSED_MS,
): number[] {
  const seed = hashSeed(id);
  const n = Math.max(0, Math.floor(count));
  const endStep = Math.floor(Math.max(0, endMs) / LEVEL_SAMPLE_MS);
  const startStep = endStep - n + 1;
  const out: number[] = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    out[i] = speechFrameUnit(seed, startStep + i);
  }
  return out;
}

/** `-qaLive 1`일 때 FakeRecorder에 넘길 결정적 말소리 dBFS 곡선(-60~0dBFS). */
export function bpSpeechMeterDb(id: string): (ms: number) => number {
  const seed = hashSeed(id);
  return (ms: number) => {
    const step = Math.floor(Math.max(0, ms) / LEVEL_SAMPLE_MS);
    return speechFrameUnit(seed, step) * 60 - 60;
  };
}

function makeParts(partCount: number, bytesPerPart = 1000) {
  return Array.from({ length: partCount }, (_, seq) => ({
    take: 0,
    seq,
    offset: seq * bytesPerPart,
    length: bytesPerPart,
  }));
}

function makeMarks(startedAtMs: number, marksMs: readonly number[]): Mark[] {
  return marksMs.map((media_ms) => ({
    take: 0,
    media_ms,
    wall_ts: new Date(startedAtMs + media_ms).toISOString(),
    created_while: 'recording',
  }));
}

function makeStoppedManifest(opts: {
  id: string;
  startedAt: Date;
  durationMs: number;
  course?: string;
  marksMs?: readonly number[];
  upload: UploadState;
}): Manifest {
  const startMs = opts.startedAt.getTime();
  const endMs = startMs + opts.durationMs;
  const startIso = new Date(startMs).toISOString();
  const endIso = new Date(endMs).toISOString();
  return {
    v: 1,
    id: opts.id,
    started_at: startIso,
    ended_at: endIso,
    settings: REC_SETTINGS,
    takes: [{ file: takeFile(opts.id, 0), offset_ms: 0, duration_ms: opts.durationMs }],
    marks: makeMarks(startMs, opts.marksMs ?? []),
    events: [
      { type: 'start', wall_ts: startIso, take: 0, media_ms: 0 },
      { type: 'stop', wall_ts: endIso, take: 0, media_ms: opts.durationMs },
    ],
    status: 'stopped',
    health_at: endIso,
    consent: { version: REC_CONSENT.version, agreed_at: startIso },
    levels: bpSpeechSeries(opts.id, opts.durationMs),
    ...(opts.course !== undefined ? { course: opts.course } : {}),
    upload: opts.upload,
  };
}

function cleanedUpload(course: string): UploadState {
  return {
    course,
    takeBytes: [4000],
    parts: makeParts(1, 4000),
    created: true,
    sent: ['0-0'],
    signedAt: null,
    error: null,
    cleaned: true,
  };
}

function failedUpload(course: string): UploadState {
  return {
    course,
    takeBytes: null,
    parts: null,
    created: false,
    sent: [],
    signedAt: null,
    error: 'error',
    cleaned: false,
  };
}

function uploadingUpload(
  course: string | null,
  sentCount: number,
  totalCount: number,
): UploadState {
  const bytesPerPart = 1000;
  return {
    course,
    takeBytes: [totalCount * bytesPerPart],
    parts: makeParts(totalCount, bytesPerPart),
    created: true,
    sent: Array.from({ length: sentCount }, (_, seq) => `0-${seq}`),
    signedAt: null,
    error: null,
    cleaned: false,
  };
}

function bpIdleManifests(): Manifest[] {
  return [
    makeStoppedManifest({
      id: MOCK_PROGRESS_ID,
      startedAt: new Date(2026, 11, 7, 10, 44),
      durationMs: 75 * MIN,
      course: '전자기학',
      marksMs: BP_IDLE_MARKS_MS,
      upload: cleanedUpload('전자기학'),
    }),
    makeStoppedManifest({
      id: MOCK_DONE_ID,
      startedAt: new Date(2026, 11, 6, 11, 44),
      durationMs: 75 * MIN,
      course: '회로이론',
      upload: cleanedUpload('회로이론'),
    }),
    makeStoppedManifest({
      id: MOCK_PHYSICS_ID,
      startedAt: new Date(2026, 11, 3, 16, 2),
      durationMs: 68 * MIN,
      course: '과목A',
      upload: cleanedUpload('과목A'),
    }),
    makeStoppedManifest({
      id: MOCK_FAIL_ID,
      startedAt: new Date(2026, 11, 2, 9, 1),
      durationMs: 72 * MIN,
      course: '과목D',
      upload: failedUpload('과목D'),
    }),
  ];
}

function bpDoneManifest(course?: string): Manifest {
  return makeStoppedManifest({
    id: BP_DONE_ID,
    startedAt: new Date(2026, 11, 7, 13, 2),
    durationMs: 75 * MIN,
    ...(course !== undefined ? { course } : {}),
    marksMs: BP_LIVE_MARKS_MS,
    // 11조각 중 2조각 보냄 → round(2 / 11 * 100) = 18%
    upload: uploadingUpload(course ?? null, 2, 11),
  });
}

function bpLiveConfig(course: string | null, paused: boolean): BpLiveConfig {
  return {
    id: BP_LIVE_ID,
    startedAtMs: new Date(2026, 11, 7, 13, 2).getTime(),
    elapsedMs: BP_LIVE_ELAPSED_MS,
    marksMs: BP_LIVE_MARKS_MS,
    course,
    paused,
    input: BP_MIC_INPUT,
    ringUnits: bpSpeechRing(BP_LIVE_ID, BP_RING_BARS, BP_LIVE_ELAPSED_MS),
    levels: bpSpeechSeries(BP_LIVE_ID, BP_LIVE_ELAPSED_MS),
  };
}

/** 시안 B+ QA 장면의 manifest·녹음 중 설정·API 감싸기 대상을 결정적으로 만든다. */
export function buildBpScene(scene: BpRecordScene): BpSceneSpec {
  switch (scene) {
    case 'bp-idle':
      return {
        scene,
        manifests: bpIdleManifests(),
        live: null,
        failIds: [MOCK_FAIL_ID],
        stallIds: [],
      };
    case 'bp-idle-nocourse': {
      const top = makeStoppedManifest({
        id: BP_IDLE_NOCOURSE_ID,
        startedAt: new Date(2026, 11, 7, 13, 2),
        durationMs: 75 * MIN,
        marksMs: BP_LIVE_MARKS_MS,
        // 25조각 중 1조각 보냄 → round(1 / 25 * 100) = 4%
        upload: uploadingUpload(null, 1, 25),
      });
      return {
        scene,
        manifests: [top, ...bpIdleManifests()],
        live: null,
        failIds: [MOCK_FAIL_ID],
        stallIds: [BP_IDLE_NOCOURSE_ID],
      };
    }
    case 'bp-empty':
      return { scene, manifests: [], live: null, failIds: [], stallIds: [] };
    case 'bp-recording':
      return {
        scene,
        manifests: [],
        live: bpLiveConfig('전자기학', false),
        failIds: [],
        stallIds: [],
      };
    case 'bp-recording-nocourse':
      return {
        scene,
        manifests: [],
        live: bpLiveConfig(null, false),
        failIds: [],
        stallIds: [],
      };
    case 'bp-paused':
      return {
        scene,
        manifests: [],
        live: bpLiveConfig('전자기학', true),
        failIds: [],
        stallIds: [],
      };
    case 'bp-done':
      return {
        scene,
        manifests: [bpDoneManifest('회로이론')],
        live: null,
        failIds: [],
        stallIds: [BP_DONE_ID],
      };
    case 'bp-done-nocourse':
      return {
        scene,
        manifests: [bpDoneManifest(undefined)],
        live: null,
        failIds: [],
        stallIds: [BP_DONE_ID],
      };
  }
}

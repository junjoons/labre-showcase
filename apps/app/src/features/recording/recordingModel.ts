// 수업 녹음 상태(S-09). 실제 녹음기(expo-audio)의 durationMillis가 시계다(일시정지 구간을 뺀 파일 안 시각).
// 순수 함수만 둔다: 같은 사건 순서를 넣으면 같은 결과가 나온다. 녹음기·파일은 recordingController가 다룬다.

/**
 * 녹음기 사건. (take, 그 take 안 media_ms)로 남긴다. 전체 오디오 시각은 워커가 take별 실제 길이로 계산한다
 * (앱이 죽은 take의 실제 길이는 기기가 모른다).
 */
export type RecEventType =
  | 'start'
  | 'pause'
  | 'resume'
  | 'system_pause'
  | 'resume_after_system'
  | 'stop'
  | 'recovered'
  | 'new_take'
  | 'file_stalled';

export type RecEvent = { type: RecEventType; wall_ts: string; take: number; media_ms: number };

/** 방금 표시. take 안 시각이고, 일시정지 중에 누르면 정지 직전 값이다. */
export type Mark = {
  take: number;
  media_ms: number;
  wall_ts: string;
  created_while: 'recording' | 'paused';
};

/**
 * 녹음 파일 한 조각(take, 배열 순서가 take 번호). file은 Documents 기준 상대 경로(절대 경로 금지: 앱 업데이트 때 컨테이너
 * 경로가 바뀐다). offset_ms는 앞 take 길이의 기기 어림 합이라 화면 표시에만 쓴다.
 */
export type Take = { file: string; offset_ms: number; duration_ms: number };

/** 실제로 prepare에 성공한 녹음 설정. */
export type RecSettings = {
  sampleRate: number;
  bitRate: number;
  numberOfChannels: 1;
  extension: '.aac';
};

export type ManifestStatus = 'recording' | 'stopped' | 'recovered';

/** 올리기 오류(쉬운 말은 recordingStatus.ts 한곳). */
export type UploadError = 'offline' | 'auth' | 'forbidden' | 'too_large' | 'missing_file' | 'error';

/** 올리기 상태(manifest에 저장해 앱이 죽어도 이어 간다). upload.ts가 다룬다. */
export type UploadState = {
  /** 고른 과목. null이면 과목 없음(워커가 enrollments.schedule로 추정). */
  course: string | null;
  /** take 파일 바이트 수와 조각 계획. 나누기 전에는 null. */
  takeBytes: number[] | null;
  parts: { take: number; seq: number; offset: number; length: number }[] | null;
  /** recording_create가 끝났는지(이미 있음 포함). */
  created: boolean;
  /** 기기 업로드 작업이 2xx·409로 끝난 조각('take-seq'). */
  sent: string[];
  /** 마지막으로 서명 URL을 받은 시각(서명은 2시간 유효). */
  signedAt: string | null;
  error: UploadError | null;
  /** 서버가 받은 뒤 parts/를 지웠는지. */
  cleaned: boolean;
};

/**
 * 녹음 소리 크기 시계열. v[i]는 녹음 시각 [i×10000, (i+1)×10000) 구간(일시정지 제외, totalMs 기준)의
 * 평균 소리 크기(0~100 정수), 소리를 못 읽은 구간은 null. 기기 안 manifest에만 두고 서버로 올리지 않는다.
 */
export type LevelSeries = { stepMs: 10000; v: (number | null)[] };

export type Manifest = {
  v: 1;
  id: string;
  started_at: string;
  settings: RecSettings;
  takes: Take[];
  marks: Mark[];
  events: RecEvent[];
  status: ManifestStatus;
  health_at: string;
  /** 첫 녹음 전 책임 문구 동의(녹음 행마다 서버에 싣는다). */
  consent: { version: string; agreed_at: string } | null;
  /** 끝난 뒤 올리기 상태. 녹음 중에는 없다. */
  upload?: UploadState;
  /** 끝낸 시각. */
  ended_at?: string;
  /** 녹음 소리 크기 시계열(기기 안 표시용, 서버에는 올리지 않는다). */
  levels?: LevelSeries;
  /** 녹음 중 고른 과목 이름. 칸이 없으면 안 고른 것. */
  course?: string;
};

/** 화면 상태. interrupted는 지난 실행에서 끊긴 녹음을 찾아 [이어서 녹음]·[끝내기]를 기다리는 상태. */
export type Phase = 'recording' | 'paused' | 'system_paused' | 'interrupted' | 'stopped';

export type Recording = {
  m: Manifest;
  phase: Phase;
  /** 마지막으로 본 파일 크기와 그 크기가 늘어난 시각(ms). 30초 넘게 안 늘면 file_stalled. */
  fileSize: number;
  grewAt: number;
  stalled: boolean;
};

/** 녹음 탭의 상태(D-89). null이면 녹음 전 대기. 탭을 옮겨도 이 값이 유지된다. */
export type Session = Recording | null;

export type RecAction =
  | {
      type: 'start';
      id: string;
      wall: number;
      settings: RecSettings;
      file: string;
      consent: Manifest['consent'];
    }
  | { type: 'status'; wall: number; takeMs: number; isRecording: boolean; fileSize: number }
  | { type: 'pause'; wall: number; takeMs: number }
  | { type: 'resume'; wall: number; takeMs: number }
  | { type: 'mark'; wall: number; takeMs: number }
  | { type: 'new_take'; wall: number; file: string }
  | { type: 'course'; name: string | null }
  | { type: 'stop'; wall: number; takeMs: number };

/** 녹음 중 과목 이름 최대 길이(초과는 무시). */
const MAX_COURSE_LEN = 200;

/** 파일이 안 자란다고 보는 시간. */
export const STALL_MS = 30_000;
/** 3시간 30분 안내, 3시간 55분 자동 끝(다글로 비동기 4시간 한도). */
export const WARN_MS = (3 * 60 + 30) * 60_000;
export const END_MS = (3 * 60 + 55) * 60_000;

const iso = (wall: number) => new Date(wall).toISOString();

const lastTake = (m: Manifest): Take => m.takes[m.takes.length - 1]!;

/** 전체 오디오 시각: 앞 조각 길이의 합 + 지금 조각 길이. */
export const totalMs = (m: Manifest): number => {
  const t = lastTake(m);
  return t ? t.offset_ms + t.duration_ms : 0;
};

/** 표시·사건의 화면용 전체 시각(기기 어림: 앞 take 길이 합 + take 안 시각). */
export const displayMs = (m: Manifest, at: { take: number; media_ms: number }): number =>
  (m.takes[at.take]?.offset_ms ?? 0) + at.media_ms;

/** 지금 조각의 길이를 녹음기 값으로 갱신한다(뒤로 가지 않는다). */
function withTakeMs(m: Manifest, takeMs: number): Manifest {
  const t = lastTake(m);
  if (!t || takeMs <= t.duration_ms) return m;
  return { ...m, takes: [...m.takes.slice(0, -1), { ...t, duration_ms: takeMs }] };
}

function addEvent(m: Manifest, type: RecEventType, wall: number): Manifest {
  const take = m.takes.length - 1;
  const ev: RecEvent = { type, wall_ts: iso(wall), take, media_ms: lastTake(m).duration_ms };
  return { ...m, events: [...m.events, ev] };
}

export function reduce(s: Session, a: RecAction): Session {
  if (a.type === 'start') {
    const m: Manifest = {
      v: 1,
      id: a.id,
      started_at: iso(a.wall),
      settings: a.settings,
      takes: [{ file: a.file, offset_ms: 0, duration_ms: 0 }],
      marks: [],
      events: [{ type: 'start', wall_ts: iso(a.wall), take: 0, media_ms: 0 }],
      status: 'recording',
      health_at: iso(a.wall),
      consent: a.consent,
    };
    return { m, phase: 'recording', fileSize: 0, grewAt: a.wall, stalled: false };
  }
  if (!s || s.phase === 'stopped') return s;

  switch (a.type) {
    case 'status': {
      if (s.phase === 'interrupted') return s;
      let m = { ...withTakeMs(s.m, a.takeMs), health_at: iso(a.wall) };
      let { phase, fileSize, grewAt, stalled } = s;
      // 사용자가 멈추지 않았는데 녹음기가 멈췄다(JS로 오는 끼어듦 이벤트가 없다).
      if (phase === 'recording' && !a.isRecording) {
        m = addEvent(m, 'system_pause', a.wall);
        phase = 'system_paused';
      } else if (phase === 'system_paused' && a.isRecording) {
        // 끼어듦이 끝나 녹음기가 스스로 다시 녹음한다(.shouldResume).
        m = addEvent(m, 'resume_after_system', a.wall);
        phase = 'recording';
        grewAt = a.wall;
      }
      if (a.fileSize > fileSize) {
        fileSize = a.fileSize;
        grewAt = a.wall;
        stalled = false;
      } else if (phase === 'recording' && !stalled && a.wall - grewAt > STALL_MS) {
        m = addEvent(m, 'file_stalled', a.wall);
        stalled = true;
      }
      return { m, phase, fileSize, grewAt, stalled };
    }
    case 'pause': {
      if (s.phase !== 'recording') return s;
      const m = addEvent(withTakeMs(s.m, a.takeMs), 'pause', a.wall);
      return { ...s, m, phase: 'paused' };
    }
    case 'resume': {
      if (s.phase !== 'paused' && s.phase !== 'system_paused') return s;
      const type = s.phase === 'paused' ? 'resume' : 'resume_after_system';
      const m = addEvent(withTakeMs(s.m, a.takeMs), type, a.wall);
      return { ...s, m, phase: 'recording', grewAt: a.wall, stalled: false };
    }
    case 'mark': {
      if (s.phase === 'interrupted') return s;
      const m0 = withTakeMs(s.m, a.takeMs);
      const mark: Mark = {
        take: m0.takes.length - 1,
        media_ms: lastTake(m0).duration_ms,
        wall_ts: iso(a.wall),
        created_while: s.phase === 'recording' ? 'recording' : 'paused',
      };
      return { ...s, m: { ...m0, marks: [...m0.marks, mark] } };
    }
    case 'new_take': {
      // 앱 복구 뒤 이어 녹음, 미디어 서비스 리셋 뒤 새 파일. 새 조각은 앞 조각 끝에서 이어진다.
      const offset = totalMs(s.m);
      let m: Manifest = {
        ...s.m,
        status: 'recording',
        takes: [...s.m.takes, { file: a.file, offset_ms: offset, duration_ms: 0 }],
      };
      m = addEvent(m, 'new_take', a.wall);
      return { m, phase: 'recording', fileSize: 0, grewAt: a.wall, stalled: false };
    }
    case 'course': {
      if (a.name === null) {
        if (!('course' in s.m)) return s;
        const { course: _unused, ...rest } = s.m;
        return { ...s, m: rest };
      }
      const trimmed = a.name.trim();
      if (!trimmed || trimmed === '과목 없음') {
        if (!('course' in s.m)) return s;
        const { course: _unused, ...rest } = s.m;
        return { ...s, m: rest };
      }
      if (trimmed.length > MAX_COURSE_LEN) return s;
      if (s.m.course === trimmed) return s;
      return { ...s, m: { ...s.m, course: trimmed } };
    }
    case 'stop': {
      const m = addEvent(withTakeMs(s.m, s.phase === 'interrupted' ? 0 : a.takeMs), 'stop', a.wall);
      return { ...s, m: { ...m, status: 'stopped', ended_at: iso(a.wall) }, phase: 'stopped' };
    }
  }
}

/** 지난 실행에서 끝나지 않은 manifest를 되살린다. 처음 찾을 때만 recovered 사건을 남긴다. */
export function recover(m: Manifest, wall: number): Recording {
  const m2: Manifest =
    m.status === 'recording' ? { ...addEvent(m, 'recovered', wall), status: 'recovered' } : m;
  return { m: m2, phase: 'interrupted', fileSize: 0, grewAt: wall, stalled: false };
}

export const isUnfinished = (m: Manifest) => m.status === 'recording' || m.status === 'recovered';

export const isRecording = (s: Session): s is Recording => s !== null && s.phase !== 'stopped';

/** 녹음 시간 한도. */
export function limitOf(ms: number): 'ok' | 'warn' | 'end' {
  if (ms >= END_MS) return 'end';
  if (ms >= WARN_MS) return 'warn';
  return 'ok';
}

// --- 녹음 설정 ---

/**
 * AAC-LC 모노 24kHz 48kbps .aac 하나로 고정한다(자동으로 내리는 순서 없음, D-216). 실제로 파일에 들어간 값은
 * 서버가 ffprobe로 기록한다(실기기에서 설정과 다른 비트레이트로 써진 사례 expo/expo#9817).
 */
export const REC_SETTINGS: RecSettings = {
  sampleRate: 24000,
  bitRate: 48000,
  numberOfChannels: 1,
  extension: '.aac',
};

/**
 * 녹음 id: 소문자 uuid v4(서버 recordings.id, Storage 경로 가운데 칸). 해시·새 네이티브 모듈 없이 전역
 * crypto.getRandomValues가 있으면 쓰고, 없으면 Math.random(중복이면 서버가 23505로 거부한다).
 */
export function newRecordingId(
  random: (n: number) => Uint8Array = (n) => {
    const b = new Uint8Array(n);
    const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } })
      .crypto;
    if (c?.getRandomValues) return c.getRandomValues(b);
    for (let i = 0; i < n; i++) b[i] = Math.floor(Math.random() * 256);
    return b;
  },
): string {
  const b = random(16);
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

// --- 입력 장치 ---

export type InputInfo = { name: string; type: string; uid: string };

/** 블루투스 HFP(에어팟 등) 입력이면 내장 마이크 uid를 돌려준다. 바꿀 필요가 없으면 null. */
export function pickBuiltInInput(inputs: InputInfo[], current: InputInfo | null): string | null {
  if (!current || current.type !== 'BluetoothHFP') return null;
  return inputs.find((i) => i.type === 'MicrophoneBuiltIn')?.uid ?? null;
}

export const inputLabel = (i: InputInfo | null) =>
  !i ? null : i.type === 'MicrophoneBuiltIn' ? 'iPhone 마이크' : i.name;

/** 저장 공간 경고 기준. */
export const LOW_SPACE_BYTES = 1_000_000_000;
export const lowSpace = (freeBytes: number | null) =>
  freeBytes !== null && freeBytes < LOW_SPACE_BYTES;

// --- 화면 글 ---

export function formatTimer(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** '1시간 15분', '12분', '1분 안쪽'. */
export function formatLength(ms: number): string {
  const min = Math.floor(ms / 60_000);
  if (min < 1) return '1분 안쪽';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? (m > 0 ? `${h}시간 ${m}분` : `${h}시간`) : `${m}분`;
}

/** 끊긴 녹음 안내. */
export const interruptedText = (m: Manifest) =>
  `지난 녹음이 중간에 끊겼어요 · 약 ${Math.max(1, Math.round(totalMs(m) / 60_000))}분까지 저장됐어요`;

/** HH:MM(기기 시간대). */
export function clockOf(wallIso: string): string {
  const d = new Date(wallIso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export const phaseText = (p: Phase) =>
  p === 'paused'
    ? '일시정지됨'
    : p === 'system_paused'
      ? '녹음이 멈췄어요'
      : p === 'interrupted'
        ? '끊김'
        : '녹음 중';

/**
 * 막대 높이 비율. null이면 호출하는 쪽이 애니메이션을 돌린다.
 * 일시정지는 15% 고정, 녹음기 metering(dBFS)이 있으면 그 값, reduced motion은 50% 고정.
 */
export function barRatio(opts: {
  paused: boolean;
  reduceMotion: boolean;
  metering?: number | null;
}): number | null {
  if (opts.paused) return 0.15;
  if (typeof opts.metering === 'number' && Number.isFinite(opts.metering)) {
    // -60dB 이하는 바닥, 0dB는 꼭대기.
    return Math.min(1, Math.max(0.1, (opts.metering + 60) / 60));
  }
  if (opts.reduceMotion) return 0.5;
  return null;
}

// --- S-14 패드 보드의 목 타이머(패드는 목 데이터 UI, 실제 녹음과 무관) ---

export type MockTimer = { elapsedSec: number; paused: boolean };
export const initialRecording = (): MockTimer => ({ elapsedSec: 0, paused: false });
export const tick = (r: MockTimer): MockTimer =>
  r.paused ? r : { ...r, elapsedSec: r.elapsedSec + 1 };
export const togglePause = (r: MockTimer): MockTimer => ({ ...r, paused: !r.paused });

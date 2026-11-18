// QA 빌드(EXPO_PUBLIC_QA=1) 전용. 일반 번들에는 들어가지 않는다(RecordingContext가 정적 분기로 require).
// QA는 녹음기 없이 장면을 연다: 가짜 녹음기·메모리 파일·권한 허용. 멈추면 조각 파일에 가짜 바이트를 써서 목 올리기가 돈다.
// launch arg `-qaRecordScene <장면>`: 녹음 탭의 상태를 탭 없이 연다(D-238).
//   idle(기본값) | recording(41:12, 표시 하나) | paused(일시정지) | system(전화 등으로 멈춤) | interrupted(약 17분 저장된 끊긴 녹음)
//   | recent(최근 녹음: 받아쓰는 중 42%·정리 끝) | failed(recent + 올리기 실패 하나, 긴 과목 이름) | consent(대기 화면 + 녹음 동의 시트, D-239)
// `-qaRoute /record-done -qaRecordScene <장면>`은 S-10을 연다(RecordDoneScreen, D-239): done(기본값, 정리 끝 + 일정 있음) | quiet(정리 끝 + 일정 없음)
//   | transcribing(받아쓰는 중 42%) | uploading(올리는 중, 조각 1/4에서 멈춘 기기 녹음) | failed(올리기 실패).
import { Settings } from 'react-native';
import {
  MOCK_DONE_ID,
  MOCK_FAIL_ID,
  MOCK_PROGRESS_ID,
  MOCK_UPLOAD_ID,
} from '../../data/mockLecture';
import { HttpError, type RecordingApi } from '../../data/recordings';
import { memoryBytes } from './chunks';
import { memoryFs, writeManifest } from './manifest';
import { FakeRecorder, RecordingController } from './recordingController';
import {
  REC_SETTINGS,
  newRecordingId,
  type Manifest,
  type ManifestStatus,
  type UploadState,
} from './recordingModel';
import { REC_CONSENT } from './recConsent';
import type { RecRuntime } from './RecordingContext';
import { takeFile } from './upload';

/** failed 장면에서 서버가 만들기를 500으로 거절하는 녹음. */
const QA_FAIL_ID = MOCK_FAIL_ID;
const MIN = 60_000;

export function createQaRuntime(): RecRuntime {
  const scene = Settings.get('qaRecordScene') as string | undefined;
  let last: FakeRecorder | null = null;
  const fs = memoryFs();
  const bytes = memoryBytes();
  const c = new RecordingController({
    createRecorder: () =>
      (last = new FakeRecorder(Date.now, {
        current: { name: 'iPhone 마이크', type: 'MicrophoneBuiltIn', uid: 'b' },
        // 1초에 10바이트(작게): 조각 나누기·올리기 흐름만 본다
        onStop: (file, ms) =>
          void bytes.files.set(file, new Uint8Array(Math.max(1, Math.floor(ms / 100)))),
      })),
    env: {
      requestPermission: async () => true,
      setRecordingMode: async () => {},
      freeBytes: () => null,
      notify: () => {},
      isForeground: () => true,
    },
    fs,
    now: Date.now,
    newId: () => newRecordingId(),
  });
  const consent = { version: REC_CONSENT.version, agreed_at: new Date().toISOString() };

  if (scene === 'recording' || scene === 'paused' || scene === 'system') {
    // 41:12 경과, 38:05에 직접 표시 한 번(시안 Recording 장면)
    void c.start(consent).then(() => {
      last?.seed((38 * 60 + 5) * 1000);
      c.mark();
      last?.seed((41 * 60 + 12) * 1000);
      c.poll(true);
      if (scene === 'paused') c.pause();
      if (scene === 'system') {
        last?.systemPause();
        c.poll(true);
      }
    });
  }

  const now = Date.now();
  const put = (
    id: string,
    status: ManifestStatus,
    ago: number,
    ms: number,
    upload?: UploadState,
  ) => {
    const m: Manifest = {
      v: 1,
      id,
      started_at: new Date(now - ago).toISOString(),
      settings: REC_SETTINGS,
      takes: [{ file: takeFile(id, 0), offset_ms: 0, duration_ms: ms }],
      marks: [],
      events: [],
      status,
      health_at: new Date(now - ago + ms).toISOString(),
      consent,
      ...(upload ? { upload } : {}),
    };
    writeManifest(fs, m);
    bytes.files.set(takeFile(id, 0), new Uint8Array(4000));
  };
  const up = (course: string, over: Partial<UploadState> = {}): UploadState => ({
    course,
    takeBytes: [4000],
    parts: [{ take: 0, seq: 0, offset: 0, length: 4000 }],
    created: true,
    sent: ['0-0'],
    signedAt: null,
    error: null,
    cleaned: true,
    ...over,
  });

  // 앱 시작 때 RecordingProvider가 restore()로 끊긴 녹음을 찾는다.
  if (scene === 'interrupted') put(newRecordingId(), 'recording', 18 * MIN, 17 * MIN + 20_000);
  if (scene === 'recent' || scene === 'failed') {
    // 목 서버 행(MOCK_LECTURE_ROWS)이 있는 두 녹음. cleaned라 올리기는 다시 돌지 않는다.
    put(MOCK_DONE_ID, 'stopped', 26 * 60 * MIN, 75 * MIN, up('회로이론'));
    put(MOCK_PROGRESS_ID, 'stopped', 3 * 60 * MIN, 75 * MIN, up('전자기학'));
  }
  if (scene === 'failed') {
    put(
      QA_FAIL_ID,
      'stopped',
      70 * MIN,
      50 * MIN,
      up('공학설계입문과 창의적 문제 해결 세미나', {
        takeBytes: null,
        parts: null,
        created: false,
        sent: [],
        error: 'error',
        cleaned: false,
      }),
    );
  }

  if (scene === 'uploading') {
    // 4조각 중 1조각을 올린 채 서버 응답을 기다리는 녹음(아래 api가 이 녹음의 호출을 끝내지 않는다)
    const parts = [0, 1, 2, 3].map((seq) => ({ take: 0, seq, offset: seq * 1000, length: 1000 }));
    put(
      MOCK_UPLOAD_ID,
      'stopped',
      20 * MIN,
      18 * MIN,
      up('공학수학', { parts, sent: ['0-0'], cleaned: false }),
    );
  }

  const never = () => new Promise<never>(() => {});
  const api =
    scene === 'failed' || scene === 'uploading'
      ? (base: RecordingApi): RecordingApi =>
          new Proxy(base, {
            get(t, k) {
              if (scene === 'uploading' && k !== 'getRecordings' && k !== 'getCourses')
                return (...a: unknown[]) =>
                  a[0] === MOCK_UPLOAD_ID ||
                  (a[0] as { id?: string } | undefined)?.id === MOCK_UPLOAD_ID
                    ? never()
                    : (Reflect.get(t, k, t) as (...b: unknown[]) => unknown).apply(t, a);
              if (k === 'createRecording')
                return async (r: { id: string }) => {
                  if (r.id === QA_FAIL_ID) throw new HttpError(500, 'qa: 올리기 실패 장면');
                  return t.createRecording(r as Parameters<RecordingApi['createRecording']>[0]);
                };
              const v = Reflect.get(t, k, t) as unknown;
              return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(t) : v;
            },
          })
      : undefined;

  return { controller: c, fs, bytes, ...(api ? { api } : {}) };
}

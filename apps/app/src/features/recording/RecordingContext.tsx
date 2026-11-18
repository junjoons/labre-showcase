import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState, Settings } from 'react-native';
import { MockProvider, useData } from '../../data';
import type { RecordingApi, RecordingRow } from '../../data/recordings';
import type { BytesFs } from './chunks';
import { RECORDINGS_DIR, listStopped, readManifest, type FsPort } from './manifest';
import { readRecConsent, saveRecConsent, type RecConsent } from './recConsent';
import { HEALTH_MS, RecordingController, type StartResult } from './recordingController';
import {
  createExpoRecorder,
  documentBytes,
  documentFs,
  nativeEnv,
  nativePut,
} from './nativeRecording';
import { lowSpace, newRecordingId, type Manifest, type Session } from './recordingModel';
import { RecordingUploader, defaultCourse, type UploadPort, type UploadProgress } from './upload';

type Value = {
  session: Session;
  /** 녹음 중 화면에 쓰는 값: 전체 오디오 시각, 레벨(dBFS), 입력 장치, 3시간 30분 안내 여부. */
  elapsedMs: number;
  level: number | null;
  input: string | null;
  warned: boolean;
  lastSaved: { id: string; ms: number } | null;
  /** 시작 전 남은 저장 공간이 1GB 아래. */
  lowSpace: boolean;
  consent: RecConsent | null;
  agree: () => RecConsent;
  start: () => Promise<StartResult>;
  /** 수업 끝: 녹음을 닫고 화면이 떠 있는 동안 올리기를 건다(과목을 안 골라도 바로). */
  end: () => Promise<{ id: string; ms: number } | null>;
  togglePause: () => void;
  mark: () => void;
  continueRecovered: () => Promise<StartResult>;
  /** 끝난 녹음(manifest)과 올리기. */
  manifest: (id: string) => Manifest | null;
  recent: () => Manifest[];
  progress: (id: string) => UploadProgress;
  resumeUpload: (id: string) => void;
  retryUpload: (id: string, row: RecordingRow | null) => Promise<void>;
  setCourse: (id: string, course: string | null) => void;
  /** 계정 삭제: 녹음 중이면 닫고, 이 폰의 녹음 파일과 manifest를 모두 지운다. */
  eraseAll: () => Promise<void>;
};

/**
 * 녹음기·파일 포트 묶음. 기본은 실제(expo-audio·expo-file-system), QA는 가짜 녹음기와 메모리 파일.
 * api는 QA 장면이 올리기 실패를 재현할 때만 데이터 제공자를 감싼다(일반 번들에는 없다).
 */
export type RecRuntime = {
  controller: RecordingController;
  fs: FsPort;
  bytes: BytesFs;
  api?: (base: RecordingApi) => RecordingApi;
};

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 장면을 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };
const createRuntime: () => RecRuntime =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('./qaRecordScene') as typeof import('./qaRecordScene')).createQaRuntime
    : () => ({
        controller: new RecordingController({
          createRecorder: createExpoRecorder,
          env: nativeEnv,
          fs: documentFs,
          now: Date.now,
          newId: () => newRecordingId(),
        }),
        fs: documentFs,
        bytes: documentBytes,
      });

/** 목 제공자의 가짜 올리기: 조금 기다렸다 200. */
const fakePut: UploadPort = {
  put: () => new Promise((r) => setTimeout(() => r(200), 400)),
};

/** 다시 열 때 이어 갈 끝난 녹음 수(최근 것부터). */
const RESUME_LIMIT = 10;

const RecordingContext = createContext<Value | null>(null);
const RecordingActiveContext = createContext(false);

// 녹음 상태는 탭 화면 밖(루트)이 쥔다. 탭을 옮겨도 녹음이 이어지고, 탭 바가 녹음 중 표시를 그린다.
// 화면에 떠 있을 때만 1초 화면 갱신, 백그라운드에서는 10초 건강 확인만 한다(백그라운드 메모리 초과로 끊긴 사례 expo/expo#16807).
export function RecordingProvider({ children }: { children: ReactNode }) {
  const data = useData();
  const [rt] = useState(createRuntime);
  const c = rt.controller;
  const [up] = useState(
    () =>
      new RecordingUploader({
        fs: rt.fs,
        bytes: rt.bytes,
        api: rt.api ? rt.api(data) : data,
        put: data instanceof MockProvider ? fakePut : nativePut,
        now: Date.now,
      }),
  );
  const [, setVersion] = useState(0);
  const [consent, setConsent] = useState(() => readRecConsent(Settings));
  const [active, setActive] = useState(AppState.currentState === 'active');

  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    const off = c.subscribe(bump);
    const offUp = up.subscribe(bump);
    // 구독 전에 끝난 변화(QA 장면의 비동기 시작 등)를 한 번 반영한다.
    bump();
    return () => {
      off();
      offUp();
    };
  }, [c, up]);
  // 앱 시작 때: 끝나지 않은 녹음이 있으면 끊긴 녹음으로 되살린다.
  useEffect(() => void c.restore(), [c]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => setActive(st === 'active'));
    return () => sub.remove();
  }, []);

  /** 끝난 녹음의 올리기를 건다(처음이면 과목 기본값으로 시작). */
  const startUpload = (m: Manifest, history: Manifest[]) =>
    up
      .start(
        m.id,
        defaultCourse(
          history.map((h) => ({ course: h.upload?.course ?? null, started_at: h.started_at })),
          m.started_at,
        ),
      )
      .catch(() => undefined);

  // 다시 열 때(앱 시작·앞으로 올 때): 끝난 녹음 중 서버가 아직 받지 않은 것을 이어 간다.
  useEffect(() => {
    if (!active) return;
    let all: Manifest[] = [];
    try {
      all = listStopped(rt.fs);
    } catch {
      return;
    }
    for (const m of all.slice(0, RESUME_LIMIT)) {
      if (!m.upload) void startUpload(m, all);
      else if (!m.upload.cleaned) void up.resume(m.id).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, up, rt]);

  const live = c.session !== null && c.session.phase !== 'interrupted';
  useEffect(() => {
    if (!live) return;
    c.poll(active);
    const id = setInterval(() => c.poll(active), active ? 1000 : HEALTH_MS);
    return () => clearInterval(id);
  }, [c, live, active]);

  const free = c.session ? null : nativeFree();
  const value: Value = {
    session: c.session,
    elapsedMs: c.elapsedMs(),
    level: c.level,
    input: c.input,
    warned: c.warned,
    lastSaved: c.lastSaved,
    lowSpace: lowSpace(free),
    consent,
    agree: () => {
      const v = saveRecConsent(Settings, Date.now());
      setConsent(v);
      return v;
    },
    start: () => c.start(readRecConsent(Settings)),
    end: async () => {
      const saved = await c.end();
      if (saved) {
        const m = readManifest(rt.fs, saved.id);
        if (m) void startUpload(m, listStopped(rt.fs));
      }
      return saved;
    },
    togglePause: () => (c.session?.phase === 'recording' ? c.pause() : c.resume()),
    mark: () => c.mark(),
    continueRecovered: () => c.continueRecovered(),
    manifest: (id) => readManifest(rt.fs, id),
    recent: () => listStopped(rt.fs).slice(0, 3),
    progress: (id) => up.progress(id),
    resumeUpload: (id) => void up.resume(id).catch(() => undefined),
    retryUpload: (id, row) => up.retry(id, row).catch(() => undefined),
    setCourse: (id, course) => void up.setCourse(id, course).catch(() => undefined),
    eraseAll: async () => {
      if (c.session) await c.end().catch(() => null);
      rt.fs.removeDir(RECORDINGS_DIR);
    },
  };
  // 탭 바는 녹음 중인지만 본다(1초 화면 갱신마다 탭 바를 다시 그리지 않게 따로 둔다).
  return (
    <RecordingActiveContext.Provider value={c.session !== null}>
      <RecordingContext.Provider value={value}>{children}</RecordingContext.Provider>
    </RecordingActiveContext.Provider>
  );
}

function nativeFree(): number | null {
  return process.env.EXPO_PUBLIC_QA === '1' ? null : nativeEnv.freeBytes();
}

export function useRecording(): Value {
  const v = useContext(RecordingContext);
  if (!v) throw new Error('useRecording은 RecordingProvider 안에서만 쓴다');
  return v;
}

/** 녹음 중(끊긴 녹음 포함)인지. 탭 바의 녹음 칸 점에 쓴다. */
export const useRecordingActive = () => useContext(RecordingActiveContext);

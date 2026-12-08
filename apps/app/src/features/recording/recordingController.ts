// 녹음기·파일·환경 포트를 묶어 녹음 한 건을 끌고 간다. React·RN을 모르는 순수 TS라 vitest로 가짜 녹음기를 넣어 시험한다.
// 실제 포트는 nativeRecording.ts(expo-audio, expo-file-system, expo-notifications), QA·시험은 FakeRecorder와 memoryFs.
import { LevelRing, SeriesBuilder, levelUnit } from './levelSeries';
import { findUnfinished, writeManifest, type FsPort } from './manifest';
import {
  END_MS,
  WARN_MS,
  REC_SETTINGS,
  inputLabel,
  pickBuiltInInput,
  recover,
  reduce,
  totalMs,
  type InputInfo,
  type LevelSeries,
  type Manifest,
  type RecAction,
  type RecSettings,
  type Session,
} from './recordingModel';

export type RecorderStatus = {
  isRecording: boolean;
  durationMillis: number;
  fileSize: number;
  metering?: number;
  mediaServicesDidReset: boolean;
};

/**
 * 녹음기 하나(조각마다 prepare로 새 파일). 녹음하는 동안 파일 이름은 녹음기가 정한다(expo-audio 기본 recording-<UUID>):
 * 고정 fileName을 주면 미디어 서비스 리셋 때 expo-audio가 같은 이름으로 다시 prepare해 지금 조각을 덮어쓴다.
 * 끝난 뒤 올리기가 recordings/<id>/<id>-<take>.aac로 옮긴다(upload.ts).
 */
export interface RecorderPort {
  prepare(settings: RecSettings): Promise<void>;
  /** 지금 조각 파일의 Documents 기준 상대 경로. 모르면 null. */
  file(): string | null;
  record(): void;
  pause(): void;
  stop(): Promise<void>;
  status(): RecorderStatus;
  onMediaReset(cb: () => void): () => void;
  inputs(): InputInfo[];
  currentInput(): Promise<InputInfo | null>;
  setInput(uid: string): void;
  release(): void;
}

/** 권한·오디오 세션·저장 공간·알림·앞뒤 상태. */
export interface RecEnv {
  requestPermission(): Promise<boolean>;
  setRecordingMode(): Promise<void>;
  freeBytes(): number | null;
  notify(title: string, body: string): void;
  isForeground(): boolean;
}

export type ControllerDeps = {
  createRecorder: () => RecorderPort;
  env: RecEnv;
  fs: FsPort;
  now: () => number;
  newId: () => string;
};

export type StartResult = 'ok' | 'denied' | 'background' | 'error' | 'busy';

/** 건강 확인 간격(백그라운드)과 manifest 갱신 간격. */
export const HEALTH_MS = 10_000;
/** 녹음 중 파형 소리 크기 읽기 간격(일반·동작 줄이기). */
export const LEVEL_SAMPLE_MS = 125;
export const LEVEL_SAMPLE_MS_REDUCED = 1000;

export class RecordingController {
  session: Session = null;
  /** 지금 입력 장치 표시('iPhone 마이크' 등). 모르면 null. */
  input: string | null = null;
  level: number | null = null;
  /** 3시간 30분 안내를 띄웠는지. */
  warned = false;
  /** 방금 끝낸 녹음(S-10 한 줄). */
  lastSaved: { id: string; ms: number } | null = null;
  private rec: RecorderPort | null = null;
  private offReset: (() => void) | null = null;
  private busy = false;
  private notifiedPause = false;
  private persistedAt = 0;
  private listeners = new Set<() => void>();
  private levelListeners = new Set<() => void>();
  private ring = new LevelRing();
  private builder = new SeriesBuilder();
  private levelMs = 0;
  private cachedLevels: readonly number[] = [];
  private cachedLevelsVersion = 0;

  constructor(private d: ControllerDeps) {}

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  subscribeLevel(fn: () => void): () => void {
    this.levelListeners.add(fn);
    return () => void this.levelListeners.delete(fn);
  }

  /** 최근 소리 크기 고리 복사본(version이 바뀔 때만 새 배열을 만든다). */
  levelsSnapshot(): readonly number[] {
    if (this.cachedLevelsVersion !== this.ring.version) {
      this.cachedLevels = this.ring.values();
      this.cachedLevelsVersion = this.ring.version;
    }
    return this.cachedLevels;
  }

  private emit() {
    this.listeners.forEach((f) => f());
  }

  private emitLevel() {
    this.levelListeners.forEach((f) => f());
  }

  private resetRing() {
    const prev = this.ring.version;
    this.ring.clear();
    if (this.ring.version !== prev) this.emitLevel();
  }

  private recordingMs(takeDurationMs: number): number {
    const s = this.session;
    if (!s) return this.levelMs;
    const t = s.m.takes[s.m.takes.length - 1];
    const dur = Number.isFinite(takeDurationMs) && takeDurationMs > 0 ? takeDurationMs : 0;
    const base = t ? t.offset_ms + Math.max(t.duration_ms, dur) : 0;
    const ms = Math.max(this.levelMs, base);
    this.levelMs = ms;
    return ms;
  }

  private syncLevels() {
    if (!this.session) return;
    const levels = this.builder.snapshot();
    if (levels) {
      this.session = { ...this.session, m: { ...this.session.m, levels } };
    } else if ('levels' in this.session.m) {
      const { levels: _unused, ...rest } = this.session.m;
      this.session = { ...this.session, m: rest };
    }
  }

  private apply(a: RecAction) {
    this.session = reduce(this.session, a);
  }

  private persist() {
    if (!this.session) return;
    this.syncLevels();
    this.persistedAt = this.d.now();
    try {
      writeManifest(this.d.fs, this.session.m);
    } catch {
      // 기록 실패는 녹음을 멈추지 않는다. 다음 사건 때 다시 쓴다.
    }
  }

  private takeMs(): number {
    return this.rec ? this.rec.status().durationMillis : 0;
  }

  /** 앱 시작 때: 상태가 recording인데 살아 있는 녹음기가 없으면 끊긴 녹음으로 되살린다. */
  restore(): Manifest | null {
    if (this.session) return null;
    let m: Manifest | null = null;
    try {
      m = findUnfinished(this.d.fs);
    } catch {
      return null;
    }
    if (!m) return null;
    this.session = recover(m, this.d.now());
    this.builder = new SeriesBuilder(this.session.m.levels);
    this.levelMs = totalMs(this.session.m);
    this.resetRing();
    this.persist();
    this.emit();
    return this.session.m;
  }

  private async openRecorder(settings: RecSettings): Promise<{ used: RecSettings; file: string }> {
    const rec = this.d.createRecorder();
    try {
      await rec.prepare(settings);
      const used = settings;
      const file = rec.file();
      if (!file) throw new Error('녹음 파일 경로를 모른다');
      await this.pickInput(rec);
      this.rec = rec;
      this.offReset = rec.onMediaReset(() => void this.onMediaReset());
      return { used, file };
    } catch (e) {
      rec.release();
      throw e;
    }
  }

  private closeRecorder() {
    this.offReset?.();
    this.offReset = null;
    this.rec?.release();
    this.rec = null;
  }

  /** 에어팟 등 블루투스 HFP 입력이면 내장 마이크로 바꾸고 입력 장치를 기억한다. */
  private async pickInput(rec: RecorderPort) {
    try {
      let cur = await rec.currentInput();
      const uid = pickBuiltInInput(rec.inputs(), cur);
      if (uid) {
        rec.setInput(uid);
        cur = await rec.currentInput();
      }
      this.input = inputLabel(cur);
    } catch {
      this.input = null;
    }
  }

  /** 녹음은 앱이 화면에 떠 있을 때만 시작한다. */
  async start(consent: Manifest['consent']): Promise<StartResult> {
    if (this.busy || this.session) return 'busy';
    if (!this.d.env.isForeground()) return 'background';
    this.busy = true;
    try {
      if (!(await this.d.env.requestPermission())) return 'denied';
      await this.d.env.setRecordingMode();
      const id = this.d.newId();
      const { used: settings, file } = await this.openRecorder(REC_SETTINGS);
      this.rec!.record();
      this.apply({ type: 'start', id, wall: this.d.now(), settings, file, consent });
      this.warned = false;
      this.notifiedPause = false;
      this.lastSaved = null;
      this.builder = new SeriesBuilder();
      this.levelMs = 0;
      this.resetRing();
      this.persist();
      return 'ok';
    } catch {
      this.closeRecorder();
      return 'error';
    } finally {
      this.busy = false;
      this.emit();
    }
  }

  pause() {
    if (!this.rec || this.session?.phase !== 'recording') return;
    const takeMs = this.takeMs();
    this.rec.pause();
    this.apply({ type: 'pause', wall: this.d.now(), takeMs });
    this.persist();
    this.emit();
  }

  /** 사용자가 멈춘 것과 녹음기가 스스로 멈춘 것(system_pause) 모두 여기서 다시 녹음한다. */
  resume() {
    const p = this.session?.phase;
    if (!this.rec || (p !== 'paused' && p !== 'system_paused')) return;
    this.rec.record();
    this.apply({ type: 'resume', wall: this.d.now(), takeMs: this.takeMs() });
    this.notifiedPause = false;
    this.persist();
    this.emit();
  }

  mark() {
    if (!this.session || this.session.phase === 'interrupted') return;
    this.apply({ type: 'mark', wall: this.d.now(), takeMs: this.takeMs() });
    this.persist();
    this.emit();
  }

  /** 녹음 중 과목 고르기·바꾸기·지우기. 세션이 없으면 아무 일도 없다. */
  setCourse(name: string | null) {
    if (!this.session) return;
    this.apply({ type: 'course', name });
    this.persist();
    this.emit();
  }

  /** 수업 끝: 녹음을 멈추고 manifest를 stopped로 바꾼다. */
  async end(): Promise<{ id: string; ms: number } | null> {
    if (this.busy || !this.session) return null;
    this.busy = true;
    try {
      const takeMs = this.takeMs();
      try {
        await this.rec?.stop();
      } catch {
        // 멈추기 실패여도 manifest는 닫는다(파일은 이미 디스크에 있다).
      }
      this.closeRecorder();
      this.apply({ type: 'stop', wall: this.d.now(), takeMs });
      this.persist();
      const m = this.session!.m;
      this.lastSaved = { id: m.id, ms: totalMs(m) };
      this.session = null;
      this.level = null;
      this.builder = new SeriesBuilder();
      this.levelMs = 0;
      this.resetRing();
      return this.lastSaved;
    } finally {
      this.busy = false;
      this.emit();
    }
  }

  /** 끊긴 녹음 [이어서 녹음]: 새 조각으로 이어 녹음한다. */
  async continueRecovered(): Promise<StartResult> {
    if (this.busy || this.session?.phase !== 'interrupted') return 'busy';
    if (!this.d.env.isForeground()) return 'background';
    this.busy = true;
    try {
      if (!(await this.d.env.requestPermission())) return 'denied';
      await this.d.env.setRecordingMode();
      const { file } = await this.openRecorder(this.session.m.settings);
      this.rec!.record();
      this.apply({ type: 'new_take', wall: this.d.now(), file });
      this.builder = new SeriesBuilder(this.session.m.levels);
      this.levelMs = totalMs(this.session.m);
      this.resetRing();
      this.persist();
      return 'ok';
    } catch {
      this.closeRecorder();
      return 'error';
    } finally {
      this.busy = false;
      this.emit();
    }
  }

  /** 미디어 서비스 리셋: 지난 파일은 끊겼으니 새 조각으로 이어 녹음한다(expo/expo#42858). */
  async onMediaReset() {
    const s = this.session;
    if (this.busy || !s || !this.rec || s.phase === 'interrupted') return;
    this.busy = true;
    try {
      // 리셋 직전까지의 길이는 마지막 상태 확인 값으로 남는다(녹음기 값은 리셋으로 0이 된다).
      // expo-audio가 스스로 다시 prepare해 둔 파일 대신 새로 준비해 확실히 새 파일에서 이어 녹음한다.
      await this.rec.prepare(s.m.settings);
      const file = this.rec.file();
      if (!file) throw new Error('녹음 파일 경로를 모른다');
      this.rec.record();
      this.apply({ type: 'new_take', wall: this.d.now(), file });
      this.persist();
    } catch {
      // 다시 준비하지 못하면 다음 상태 확인이 system_pause로 잡아 [다시 녹음]을 띄운다.
    } finally {
      this.busy = false;
      this.emit();
    }
  }

  /**
   * 녹음 중 소리 크기를 읽어 파형 고리와 10초 평균 시계열에 쌓는다.
   * 파형 전용 구독(subscribeLevel)만 알리고 일반 subscribe는 부르지 않는다.
   */
  sampleLevel() {
    if (!this.session || this.session.phase !== 'recording' || !this.rec || this.busy) return;
    const st = this.rec.status();
    const unit = levelUnit(st.metering);
    if (unit === null) return;
    const ms = this.recordingMs(st.durationMillis);
    this.ring.push(unit);
    this.builder.add(ms, unit);
    this.emitLevel();
  }

  /**
   * 시험·QA용: 파형 고리와 10초 평균 시계열을 미리 채운다.
   * 일반 녹음 경로에서는 부르지 않는다.
   */
  seedLevels(units: readonly number[], series?: LevelSeries): void {
    const prev = this.ring.version;
    this.ring.clear();
    for (const u of units) {
      if (typeof u === 'number' && Number.isFinite(u)) {
        this.ring.push(Math.min(1, Math.max(0, u)));
      }
    }
    if (this.ring.version !== prev) this.emitLevel();

    if (series !== undefined) {
      this.builder = new SeriesBuilder(series);
      if (this.session) {
        this.levelMs = Math.max(this.levelMs, totalMs(this.session.m));
        this.persist();
        this.emit();
      }
    }
  }

  /**
   * 상태 확인. 화면에 떠 있으면 1초마다(화면 갱신), 백그라운드면 10초마다(건강 확인만) 부른다.
   * 백그라운드에서는 상태가 바뀔 때만 화면에 알린다.
   */
  poll(foreground: boolean) {
    const s = this.session;
    if (!s || !this.rec || this.busy || s.phase === 'interrupted') return;
    const st = this.rec.status();
    if (st.mediaServicesDidReset) {
      void this.onMediaReset();
      return;
    }
    const before = s;
    const now = this.d.now();
    this.apply({
      type: 'status',
      wall: now,
      takeMs: st.durationMillis,
      isRecording: st.isRecording,
      fileSize: st.fileSize,
    });
    this.level = typeof st.metering === 'number' ? st.metering : null;
    const after = this.session!;
    const total = totalMs(after.m);
    if (after.phase === 'recording') {
      const unit = levelUnit(st.metering);
      if (unit !== null) {
        this.levelMs = Math.max(this.levelMs, total);
        this.builder.add(this.levelMs, unit);
      }
    }
    const changed =
      after.phase !== before.phase || after.m.events.length !== before.m.events.length;

    if (after.phase === 'system_paused' && !this.notifiedPause && !this.d.env.isForeground()) {
      this.notifiedPause = true;
      this.d.env.notify('녹음이 멈췄어요', '앱을 열고 [다시 녹음]을 눌러 주세요.');
    }
    if (total >= WARN_MS && !this.warned) {
      this.warned = true;
      if (!this.d.env.isForeground())
        this.d.env.notify(
          '녹음이 3시간 30분을 넘었어요',
          '3시간 55분이 되면 자동으로 끝내고 저장해요.',
        );
    }
    if (total >= END_MS) {
      void this.end().then((saved) => {
        if (saved && !this.d.env.isForeground())
          this.d.env.notify('녹음을 끝내고 저장했어요', '3시간 55분이 되어 자동으로 끝냈어요.');
      });
      return;
    }
    if (changed || now - this.persistedAt >= HEALTH_MS) this.persist();
    if (foreground || changed) this.emit();
  }

  /** 지금 전체 오디오 시각(ms). */
  elapsedMs(): number {
    return this.session ? totalMs(this.session.m) : 0;
  }
}

/** 시험·QA용 가짜 녹음기. durationMillis는 일시정지 구간을 뺀 누적 시간이다. */
export class FakeRecorder implements RecorderPort {
  prepared: { settings: RecSettings; file: string }[] = [];
  released = false;
  selectedInput: string | null = null;
  private base = 0;
  private since: number | null = null;
  private resetFns = new Set<() => void>();
  private meteringOverride: { value: number | undefined } | null = null;

  constructor(
    private now: () => number,
    private opts: {
      reject?: (s: RecSettings) => boolean;
      /** 조각 파일 이름(실제는 recording-<UUID>). */
      name?: () => string;
      inputs?: InputInfo[];
      current?: InputInfo | null;
      /** 멈출 때 지금 조각 파일에 쓸 바이트 수를 알린다(QA 장면의 가짜 올리기용). */
      onStop?: (file: string, ms: number) => void;
      /** 녹음 시각(ms)에 따른 가짜 소리 크기(dBFS). undefined면 status()에 metering을 싣지 않는다. */
      meter?: (ms: number) => number | undefined;
    } = {},
  ) {}

  private k = 0;
  async prepare(settings: RecSettings) {
    if (this.opts.reject?.(settings)) throw new Error('Failed to prepare recorder');
    const name = this.opts.name ? this.opts.name() : `recording-${++this.k}`;
    this.prepared.push({ settings, file: `ExpoAudio/${name}${settings.extension}` });
    this.base = 0;
    this.since = null;
  }
  file() {
    return this.prepared.at(-1)?.file ?? null;
  }
  record() {
    if (this.since === null) this.since = this.now();
  }
  pause() {
    if (this.since !== null) this.base += this.now() - this.since;
    this.since = null;
  }
  async stop() {
    this.pause();
    const f = this.file();
    if (f) this.opts.onStop?.(f, this.base);
  }
  status(): RecorderStatus {
    const ms = this.base + (this.since !== null ? this.now() - this.since : 0);
    const metering = this.meteringOverride ? this.meteringOverride.value : this.opts.meter?.(ms);
    const st: RecorderStatus = {
      isRecording: this.since !== null,
      durationMillis: ms,
      fileSize: Math.floor(ms * 6),
      mediaServicesDidReset: false,
    };
    if (metering !== undefined) st.metering = metering;
    return st;
  }
  onMediaReset(cb: () => void) {
    this.resetFns.add(cb);
    return () => void this.resetFns.delete(cb);
  }
  inputs() {
    return this.opts.inputs ?? [];
  }
  async currentInput() {
    const all = this.opts.inputs ?? [];
    if (this.selectedInput) return all.find((i) => i.uid === this.selectedInput) ?? null;
    return this.opts.current ?? null;
  }
  setInput(uid: string) {
    this.selectedInput = uid;
  }
  release() {
    this.released = true;
  }

  // 시험 조작
  /** 끼어듦(전화·Siri)으로 녹음기가 스스로 멈춘다. */
  systemPause() {
    this.pause();
  }
  /** 지금 조각 길이를 ms로 맞춘다(QA 장면). */
  seed(ms: number) {
    this.base = ms;
    if (this.since !== null) this.since = this.now();
  }
  /** 시험용 소리 크기(dBFS)를 지정한다. undefined면 status()에 metering을 싣지 않는다. */
  setMetering(db: number | undefined) {
    this.meteringOverride = { value: db };
  }
  /** 미디어 서비스 리셋. */
  resetMedia() {
    this.base = 0;
    this.since = null;
    this.resetFns.forEach((f) => f());
  }
}

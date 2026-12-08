// 끝난 녹음 올리기 상태 기계(D-216). 상태는 manifest.upload에 저장해 앱이 죽어도 이어 간다.
// 녹음이 끝나면 iOS가 JS를 곧 멈추므로, 화면이 떠 있는 동안 ① 조각 파일 ② recording_create ③ 조각 수만큼 서명 URL을
// 한 번에(2시간 유효) ④ 업로드 작업(iOS 백그라운드 URLSession)을 전부 건다. 완료 판정은 워커가 Storage 목록으로 한다
// (앱은 '다 올렸다'를 알리지 않는다). 다시 열면 recordings.status와 자기 접두사 Storage 목록을 보고 없는 조각만 새 서명으로 건다.
import {
  HttpError,
  type RecordingApi,
  type RecordingCreate,
  type RecordingRow,
} from '../../data/recordings';
import {
  partFile,
  partKey,
  partsDir,
  planParts,
  writeParts,
  type BytesFs,
  type PartPlan,
} from './chunks';
import { RECORDINGS_DIR, readManifest, writeManifest, type FsPort } from './manifest';
import type { Manifest, UploadError, UploadState } from './recordingModel';

/** PUT으로 파일 하나를 올린다. HTTP 상태를 돌려주고, 네트워크 실패면 던진다. */
export interface UploadPort {
  put(fileRel: string, url: string, headers: Record<string, string>): Promise<number>;
}

export type UploaderDeps = {
  fs: FsPort;
  bytes: BytesFs;
  api: RecordingApi;
  put: UploadPort;
  now: () => number;
};

/** 같은 조각이 HTTP 오류로 이만큼 실패하면 [다시 올리기]까지 다시 걸지 않는다(403 반복 방지). */
export const MAX_PART_FAILURES = 3;
/** 서버 사건 한도(029: 200개, 16384바이트). 여유를 둔다. */
const MAX_EVENTS = 200;
const MAX_EVENT_BYTES = 16_000;
const MAX_MARKS = 500;

class MissingFileError extends Error {}

export const takeFile = (id: string, take: number) => `${RECORDINGS_DIR}/${id}/${id}-${take}.aac`;

const initial = (course: string | null): UploadState => ({
  course,
  takeBytes: null,
  parts: null,
  created: false,
  sent: [],
  signedAt: null,
  error: null,
  cleaned: false,
});

/** 서버가 받은 뒤인지(uploading을 지남). upload_* 실패는 다시 올려야 하니 아니다. */
export const pastUpload = (r: RecordingRow) => r.status !== 'uploading' && !isUploadFailure(r);
export const isUploadFailure = (r: RecordingRow | null) =>
  !!r && r.status === 'failed' && (r.errorCode ?? '').startsWith('upload_');

export function classify(e: unknown): UploadError {
  if (e instanceof MissingFileError) return 'missing_file';
  if (e instanceof HttpError) {
    if (e.status === 401) return 'auth';
    if (e.status === 403) return 'forbidden';
    if (e.status === 413) return 'too_large';
    return 'error';
  }
  // RN fetch의 네트워크 실패는 TypeError('Network request failed')
  return e instanceof TypeError ? 'offline' : 'error';
}

/** 빈 take(0바이트)는 서버에 보내지 않는다(조각 없는 take를 서버가 거부). 원래 번호 → 서버 번호. */
function serverTakes(takeBytes: number[]): Map<number, number> {
  const map = new Map<number, number>();
  takeBytes.forEach((b, i) => {
    if (b > 0) map.set(i, map.size);
  });
  return map;
}

/** recording_create 인자. 동의가 없거나 보낼 take가 없으면 null. */
export function buildCreate(
  m: Manifest,
  takeBytes: number[],
  course: string | null,
): RecordingCreate | null {
  if (!m.consent) return null;
  const map = serverTakes(takeBytes);
  if (map.size === 0) return null;
  const sizes = [...map.keys()].map((i) => takeBytes[i]!);
  const events: RecordingCreate['events'] = [];
  let used = 2;
  for (const e of m.events) {
    const take = map.get(e.take);
    if (take === undefined) continue;
    const ev = { type: e.type, wall_ts: e.wall_ts, take, media_ms: Math.round(e.media_ms) };
    used += JSON.stringify(ev).length + 1;
    if (events.length >= MAX_EVENTS || used > MAX_EVENT_BYTES) break;
    events.push(ev);
  }
  return {
    id: m.id,
    startedAt: m.started_at,
    endedAt: m.ended_at ?? m.events.at(-1)?.wall_ts ?? null,
    courseName: course,
    sampleRate: m.settings.sampleRate,
    bitrate: m.settings.bitRate,
    takes: [...map].map(([i, take]) => ({
      take,
      approx_ms: Math.round(m.takes[i]?.duration_ms ?? 0),
      bytes: takeBytes[i]!,
    })),
    parts: planParts(sizes).map((p) => ({ take: p.take, seq: p.seq, bytes: p.length })),
    marks: m.marks
      .filter((k) => map.has(k.take))
      .slice(0, MAX_MARKS)
      .map((k) => ({
        take: map.get(k.take)!,
        media_ms: Math.round(k.media_ms),
        wall_ts: k.wall_ts,
      })),
    events,
    consentVersion: m.consent.version,
    consentedAt: m.consent.agreed_at,
  };
}

/** 같은 요일·비슷한 시각(90분 안)에 지난번 고른 과목. 기기 시간대 기준. */
export function defaultCourse(
  history: { course: string | null; started_at: string }[],
  startedAt: string,
): string | null {
  const d = new Date(startedAt);
  const min = d.getHours() * 60 + d.getMinutes();
  const hit = history
    .filter((h) => {
      if (!h.course || h.started_at >= startedAt) return false;
      const x = new Date(h.started_at);
      return x.getDay() === d.getDay() && Math.abs(x.getHours() * 60 + x.getMinutes() - min) <= 90;
    })
    .sort((a, b) => (a.started_at < b.started_at ? 1 : -1));
  return hit[0]?.course ?? null;
}

/** 올리기 시작 과목: 녹음 중 고른 과목이 있으면 그대로, 없으면 같은 요일·시각 추정. */
export function initialCourse(
  m: Manifest,
  history: { course: string | null; started_at: string }[],
): string | null {
  const chosen = typeof m.course === 'string' ? m.course.trim() : '';
  if (chosen) return chosen;
  return defaultCourse(history, m.started_at);
}

export type UploadProgress = { sent: number; total: number; active: number };

export class RecordingUploader {
  /** 이 실행에서 업로드 작업이 걸려 있는 조각(id → 'take-seq'). */
  private active = new Map<string, Set<string>>();
  /** 이 실행에서 HTTP 오류로 실패한 횟수('id:take-seq'). */
  private failures = new Map<string, number>();
  private running = new Set<string>();
  private listeners = new Set<() => void>();

  constructor(readonly deps: UploaderDeps) {}

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  private emit() {
    this.listeners.forEach((f) => f());
  }

  private save(m: Manifest, u: UploadState) {
    m.upload = u;
    writeManifest(this.deps.fs, m);
  }

  private activeOf(id: string): Set<string> {
    let s = this.active.get(id);
    if (!s) this.active.set(id, (s = new Set()));
    return s;
  }

  progress(id: string): UploadProgress {
    const u = readManifest(this.deps.fs, id)?.upload;
    return {
      sent: u?.sent.length ?? 0,
      total: u?.parts?.length ?? 0,
      active: this.active.get(id)?.size ?? 0,
    };
  }

  /** '수업 끝' 직후(화면이 떠 있을 때). 과목을 안 골라도 바로 시작한다. */
  async start(id: string, course: string | null): Promise<void> {
    const m = readManifest(this.deps.fs, id);
    if (!m || m.status !== 'stopped') return;
    if (!m.upload) this.save(m, initial(course));
    await this.run(id);
  }

  /** 다시 열 때·화면 갱신 때. 이미 하는 중이면 아무 일도 없다. */
  resume(id: string): Promise<void> {
    return this.run(id);
  }

  /**
   * [다시 올리기]. 워커가 upload_*로 실패 처리했으면 recording_upload_restart 뒤 모든 조각을 처음부터,
   * 기기 쪽 오류면 실패 횟수를 지우고 다시 이어 간다.
   */
  async retry(id: string, row: RecordingRow | null): Promise<void> {
    for (const k of [...this.failures.keys()]) if (k.startsWith(`${id}:`)) this.failures.delete(k);
    const m = readManifest(this.deps.fs, id);
    if (!m?.upload) return;
    let fresh = false;
    if (isUploadFailure(row)) {
      try {
        fresh = await this.deps.api.restartRecordingUpload(id);
      } catch (e) {
        this.save(m, { ...m.upload, error: classify(e) });
        this.emit();
        return;
      }
    }
    this.save(m, {
      ...m.upload,
      error: null,
      ...(fresh ? { sent: [], cleaned: false, signedAt: null } : {}),
    });
    await this.run(id, fresh);
  }

  /** 과목 고르기·바꾸기. 행이 있으면 recording_set_course, 없으면 만들 때 싣는다. */
  async setCourse(id: string, course: string | null): Promise<void> {
    const m = readManifest(this.deps.fs, id);
    if (!m?.upload) return;
    this.save(m, { ...m.upload, course });
    this.emit();
    if (m.upload.created) await this.deps.api.setRecordingCourse(id, course);
  }

  private async run(id: string, fresh = false): Promise<void> {
    if (this.running.has(id)) return;
    this.running.add(id);
    try {
      await this.step(id, fresh);
    } finally {
      this.running.delete(id);
      this.emit();
    }
  }

  private async step(id: string, fresh: boolean): Promise<void> {
    const m = readManifest(this.deps.fs, id);
    if (!m || m.status !== 'stopped' || !m.upload) return;
    let u = m.upload;
    if (u.error === 'too_large' || u.cleaned) return;
    try {
      // ① take 원본 이름 정리와 조각 파일
      const plan = await this.ensureParts(m, u);
      u = m.upload!;

      // ② 녹음 행
      let row: RecordingRow | null = null;
      if (u.created) {
        row = (await this.deps.api.getRecordings({ ids: [id] }))[0] ?? null;
      }
      if (!row) {
        const body = buildCreate(m, u.takeBytes!, u.course);
        if (!body) throw new MissingFileError('동의나 보낼 take가 없다');
        try {
          await this.deps.api.createRecording(body);
        } catch (e) {
          if (!(e instanceof HttpError && e.status === 409)) throw e;
        }
        u = { ...u, created: true, error: null };
        this.save(m, u);
      } else if (row.status !== 'uploading') {
        if (pastUpload(row)) {
          // ③ 서버가 받았다: 올리기용 parts/만 지운다(take 원본은 남긴다)
          this.deps.bytes.remove(partsDir(id));
          u = { ...u, cleaned: true, error: null };
          this.save(m, u);
        }
        return;
      }

      // ④ 없는 조각만 새 서명으로
      const active = this.activeOf(id);
      const sent = new Set(u.sent);
      const want = plan.filter((p) => {
        const k = partKey(p);
        return (
          (fresh || !sent.has(k)) &&
          !active.has(k) &&
          (this.failures.get(`${id}:${k}`) ?? 0) < MAX_PART_FAILURES
        );
      });
      if (want.length === 0) return;
      let missing = want;
      if (!fresh) {
        const stored = new Map(
          (await this.deps.api.listRecordingParts(id)).map((o) => [o.name, o.size]),
        );
        const there = want.filter((p) => stored.get(`${partKey(p)}.aac`) === p.length);
        there.forEach((p) => sent.add(partKey(p)));
        missing = want.filter((p) => !there.includes(p));
        if (there.length) {
          u = { ...u, sent: [...sent] };
          this.save(m, u);
        }
      }
      if (missing.length === 0) return;
      const signed = await this.deps.api.signRecordingUploads(
        id,
        missing.map((p) => ({ take: p.take, seq: p.seq })),
      );
      u = { ...u, signedAt: new Date(this.deps.now()).toISOString(), error: null };
      this.save(m, u);
      for (const s of signed) {
        const k = partKey(s);
        active.add(k);
        this.deps.put.put(partFile(id, s), s.url, s.headers).then(
          (status) => this.onResult(id, k, status),
          (e) => this.onResult(id, k, e instanceof Error ? e : new Error(String(e))),
        );
      }
    } catch (e) {
      const cur = readManifest(this.deps.fs, id) ?? m;
      this.save(cur, { ...(cur.upload ?? u), error: classify(e) });
    }
  }

  /** take 원본을 recordings/<id>/<id>-<take>.aac로 옮기고 계획대로 조각 파일을 만든다(이미 있으면 건너뜀). */
  private async ensureParts(m: Manifest, u0: UploadState): Promise<PartPlan[]> {
    const { bytes } = this.deps;
    let u = u0;
    m.takes.forEach((t, i) => {
      const dest = takeFile(m.id, i);
      if (t.file === dest) {
        if (bytes.size(dest) === null) throw new MissingFileError(`take ${i}`);
        return;
      }
      if (bytes.size(t.file) !== null) bytes.move(t.file, dest);
      else if (bytes.size(dest) === null) throw new MissingFileError(`take ${i}`);
      m.takes[i] = { ...t, file: dest };
      this.save(m, u);
    });
    if (!u.takeBytes || !u.parts) {
      const takeBytes = m.takes.map((_, i) => bytes.size(takeFile(m.id, i)) ?? 0);
      const map = serverTakes(takeBytes);
      if (map.size === 0) throw new MissingFileError('빈 녹음');
      const parts = planParts([...map.keys()].map((i) => takeBytes[i]!));
      u = { ...u, takeBytes, parts };
      this.save(m, u);
    }
    const map = serverTakes(u.takeBytes!);
    const files = [...map.keys()].map((i) => takeFile(m.id, i));
    await writeParts(bytes, m.id, files, u.parts!);
    return u.parts!;
  }

  private onResult(id: string, k: string, r: number | Error) {
    this.active.get(id)?.delete(k);
    const m = readManifest(this.deps.fs, id);
    if (!m?.upload) return this.emit();
    const u = m.upload;
    if (typeof r === 'number' && ((r >= 200 && r < 300) || r === 409)) {
      // 409(이미 있음)도 성공이다. 워커가 바이트 수로 다시 확인한다.
      const sent = u.sent.includes(k) ? u.sent : [...u.sent, k];
      const done = sent.length >= (u.parts?.length ?? 0);
      this.save(m, { ...u, sent, error: done ? null : u.error });
    } else if (typeof r === 'number') {
      const fk = `${id}:${k}`;
      this.failures.set(fk, (this.failures.get(fk) ?? 0) + 1);
      const error: UploadError = r === 413 ? 'too_large' : r === 403 ? 'forbidden' : 'error';
      this.save(m, { ...u, error: u.error === 'too_large' ? u.error : error });
    } else {
      this.save(m, { ...u, error: u.error === 'too_large' ? u.error : 'offline' });
    }
    this.emit();
  }
}

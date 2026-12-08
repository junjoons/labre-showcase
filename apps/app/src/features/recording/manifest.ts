// 녹음마다 Documents/recordings/<id>/manifest.json. 앱이 죽어도 다음 실행 때 찾을 수 있게
// 표시·사건마다 임시 파일에 쓰고 이름을 바꿔(원자적) 갱신한다. 경로는 모두 Documents 기준 상대 경로다.
import { parseLevels } from './levelSeries';
import { isUnfinished, type Manifest } from './recordingModel';

export { parseLevels };

/** Documents 기준 상대 경로로만 다루는 파일 포트. 실제는 expo-file-system, 시험·QA는 메모리. */
export interface FsPort {
  read(rel: string): string | null;
  write(rel: string, text: string): void;
  /** 덮어쓰며 옮긴다. */
  move(fromRel: string, toRel: string): void;
  /** 하위 폴더 이름들. 폴더가 없으면 []. */
  dirs(rel: string): string[];
  /** 폴더와 그 안의 파일을 모두 지운다. 없으면 아무 일도 없다. */
  removeDir(rel: string): void;
}

export const RECORDINGS_DIR = 'recordings';
export const manifestPath = (id: string) => `${RECORDINGS_DIR}/${id}/manifest.json`;
const tmpPath = (id: string) => `${RECORDINGS_DIR}/${id}/manifest.json.tmp`;

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const isRelative = (p: unknown): p is string =>
  typeof p === 'string' &&
  p.length > 0 &&
  !p.startsWith('/') &&
  !/^[a-z]+:/i.test(p) &&
  !p.split('/').includes('..');

export function writeManifest(fs: FsPort, m: Manifest): void {
  if (!ID_RE.test(m.id)) throw new Error('녹음 id 형식이 아니다');
  if (!m.takes.every((t) => isRelative(t.file))) throw new Error('조각 경로는 상대 경로여야 한다');
  fs.write(tmpPath(m.id), JSON.stringify(m));
  fs.move(tmpPath(m.id), manifestPath(m.id));
}

/** 모양이 맞는 manifest만 돌려준다. 절대 경로 조각이 있으면 버린다. */
export function parseManifest(text: string | null): Manifest | null {
  if (!text) return null;
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return null;
  }
  const m = v as Partial<Manifest> | null;
  if (!m || m.v !== 1 || typeof m.id !== 'string' || !ID_RE.test(m.id)) return null;
  if (!Array.isArray(m.takes) || m.takes.length === 0) return null;
  if (
    !m.takes.every(
      (t) =>
        t &&
        isRelative(t.file) &&
        typeof t.offset_ms === 'number' &&
        typeof t.duration_ms === 'number',
    )
  )
    return null;
  if (!Array.isArray(m.marks) || !Array.isArray(m.events)) return null;
  if (m.status !== 'recording' && m.status !== 'stopped' && m.status !== 'recovered') return null;
  if (!m.settings || typeof m.started_at !== 'string') return null;
  if ('levels' in m) {
    const levels = parseLevels(m.levels);
    if (levels) m.levels = levels;
    else delete m.levels;
  }
  if ('course' in m) {
    if (typeof m.course === 'string' && m.course.trim().length > 0) {
      m.course = m.course.trim();
    } else {
      delete m.course;
    }
  }
  return m as Manifest;
}

/** 원본이 없으면(이름 바꾸기 도중 죽음) 임시 파일을 읽는다. */
export function readManifest(fs: FsPort, id: string): Manifest | null {
  return parseManifest(fs.read(manifestPath(id))) ?? parseManifest(fs.read(tmpPath(id)));
}

/** 끝나지 않은(recording|recovered) 녹음 중 가장 최근 것. */
export function findUnfinished(fs: FsPort): Manifest | null {
  const found = fs
    .dirs(RECORDINGS_DIR)
    .filter((d) => ID_RE.test(d))
    .map((d) => readManifest(fs, d))
    .filter((m): m is Manifest => !!m && isUnfinished(m))
    .sort((a, b) => (a.started_at < b.started_at ? 1 : -1));
  return found[0] ?? null;
}

/** 끝난(stopped) 녹음 전부, 최근 것부터. 녹음 탭 최근 녹음과 과목 기본값에 쓴다. */
export function listStopped(fs: FsPort): Manifest[] {
  return fs
    .dirs(RECORDINGS_DIR)
    .filter((d) => ID_RE.test(d))
    .map((d) => readManifest(fs, d))
    .filter((m): m is Manifest => !!m && m.status === 'stopped')
    .sort((a, b) => (a.started_at < b.started_at ? 1 : -1));
}

/** 시험·QA용 메모리 파일 포트. */
export function memoryFs(): FsPort & { files: Map<string, string> } {
  const files = new Map<string, string>();
  return {
    files,
    read: (rel) => files.get(rel) ?? null,
    write: (rel, text) => void files.set(rel, text),
    move: (from, to) => {
      const t = files.get(from);
      if (t === undefined) throw new Error(`없는 파일: ${from}`);
      files.set(to, t);
      files.delete(from);
    },
    removeDir: (rel) => {
      const pre = `${rel}/`;
      for (const k of [...files.keys()]) if (k.startsWith(pre)) files.delete(k);
    },
    dirs: (rel) => {
      const pre = `${rel}/`;
      return [
        ...new Set(
          [...files.keys()]
            .filter((k) => k.startsWith(pre))
            .map((k) => k.slice(pre.length).split('/')[0]!),
        ),
      ];
    },
  };
}

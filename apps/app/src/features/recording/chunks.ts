// 끝난 녹음을 6MB 바이트 조각으로 나눈다(Supabase Free 전역 파일 한도 50MB, 표준 업로드는 6MB 이하). ADTS는 바이트를
// 이어 붙이면 원본과 같아서 워커가 seq 순서로 이어 붙인다. 확인 값은 바이트 수뿐이다(해시 없음, 서버가 바이트 수와 ffprobe로 본다).
// 파일 전체를 메모리에 올리지 않는다: 파일 핸들로 1MB씩 읽어 조각 파일에 쓴다.

export const PART_BYTES = 6 * 1024 * 1024;
export const READ_BYTES = 1024 * 1024;

export type PartKey = { take: number; seq: number };
export type PartPlan = PartKey & { offset: number; length: number };

/** 조각 파일: Documents/recordings/<id>/parts/<take>-<seq>.aac */
export const partsDir = (id: string) => `recordings/${id}/parts`;
export const partFile = (id: string, p: PartKey) => `${partsDir(id)}/${p.take}-${p.seq}.aac`;
export const partKey = (p: PartKey) => `${p.take}-${p.seq}`;

/** take마다 파일 길이 → 조각 계획. 같은 입력이면 같은 계획. */
export function planParts(takeBytes: number[]): PartPlan[] {
  if (takeBytes.length === 0) throw new Error('take가 없다');
  const out: PartPlan[] = [];
  takeBytes.forEach((size, take) => {
    if (!Number.isInteger(size) || size <= 0) throw new Error(`take ${take} 파일이 비었다`);
    for (let seq = 0, offset = 0; offset < size; seq++, offset += PART_BYTES) {
      out.push({ take, seq, offset, length: Math.min(PART_BYTES, size - offset) });
    }
  });
  return out;
}

/** expo-file-system FileHandle의 필요한 부분. */
export interface ByteHandle {
  offset: number | null;
  readBytes(length: number): Promise<Uint8Array>;
  writeBytes(bytes: Uint8Array): Promise<void>;
  close(): void;
}

/** Documents 기준 상대 경로 바이트 파일 포트. 실제는 expo-file-system, 시험·QA는 메모리. */
export interface BytesFs {
  /** 파일 크기. 없으면 null. */
  size(rel: string): number | null;
  /** 'w'는 새로 만든다(있으면 비운다). 상위 폴더도 만든다. */
  open(rel: string, mode: 'r' | 'w'): ByteHandle;
  /** 덮어쓰며 옮긴다. */
  move(fromRel: string, toRel: string): void;
  /** 파일이나 폴더를 지운다. 없으면 아무 일도 없다. */
  remove(rel: string): void;
}

/** 계획대로 조각 파일을 쓴다. 이미 맞는 크기로 있는 조각은 건너뛴다(앱이 죽은 뒤 다시 해도 같다). */
export async function writeParts(
  fs: BytesFs,
  id: string,
  takeFiles: string[],
  plan: PartPlan[],
): Promise<void> {
  for (const p of plan) {
    const dest = partFile(id, p);
    if (fs.size(dest) === p.length) continue;
    const src = takeFiles[p.take];
    if (!src) throw new Error(`take ${p.take} 파일이 없다`);
    const r = fs.open(src, 'r');
    try {
      const w = fs.open(dest, 'w');
      try {
        r.offset = p.offset;
        let left = p.length;
        while (left > 0) {
          const b = await r.readBytes(Math.min(READ_BYTES, left));
          if (b.length === 0) throw new Error('원본이 계획보다 짧다');
          await w.writeBytes(b);
          left -= b.length;
        }
      } finally {
        w.close();
      }
    } finally {
      r.close();
    }
    if (fs.size(dest) !== p.length) throw new Error('조각 크기가 다르다');
  }
}

/** 시험·QA용 메모리 바이트 파일. reads는 한 번에 읽은 바이트 수, handles는 열린 핸들. */
export function memoryBytes() {
  const files = new Map<string, Uint8Array>();
  const reads: number[] = [];
  const handles = new Set<ByteHandle>();
  const fs: BytesFs = {
    size: (rel) => files.get(rel)?.length ?? null,
    open: (rel, mode) => {
      if (mode === 'r' && !files.has(rel)) throw new Error(`없는 파일: ${rel}`);
      if (mode === 'w') files.set(rel, new Uint8Array(0));
      const h: ByteHandle = {
        offset: 0,
        readBytes: async (n) => {
          reads.push(n);
          const f = files.get(rel)!;
          const at = h.offset ?? 0;
          const b = f.slice(at, at + n);
          h.offset = at + b.length;
          return b;
        },
        writeBytes: async (b) => {
          const f = files.get(rel)!;
          const at = h.offset ?? 0;
          const next = new Uint8Array(Math.max(f.length, at + b.length));
          next.set(f);
          next.set(b, at);
          files.set(rel, next);
          h.offset = at + b.length;
        },
        close: () => {
          handles.delete(h);
          h.offset = null;
        },
      };
      handles.add(h);
      return h;
    },
    move: (from, to) => {
      const f = files.get(from);
      if (!f) throw new Error(`없는 파일: ${from}`);
      files.set(to, f);
      files.delete(from);
    },
    remove: (rel) => {
      for (const k of [...files.keys()]) if (k === rel || k.startsWith(`${rel}/`)) files.delete(k);
    },
  };
  return Object.assign(fs, { files, reads, handles });
}

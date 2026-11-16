import { describe, expect, it } from 'vitest';
import {
  PART_BYTES,
  READ_BYTES,
  memoryBytes,
  partFile,
  planParts,
  writeParts,
  type PartPlan,
} from './chunks';

const MB = 1024 * 1024;

describe('조각 계획', () => {
  it('take마다 6MB씩, 마지막 조각은 나머지', () => {
    expect(PART_BYTES).toBe(6 * MB);
    const plan = planParts([13 * MB, 5]);
    expect(plan).toEqual([
      { take: 0, seq: 0, offset: 0, length: 6 * MB },
      { take: 0, seq: 1, offset: 6 * MB, length: 6 * MB },
      { take: 0, seq: 2, offset: 12 * MB, length: MB },
      { take: 1, seq: 0, offset: 0, length: 5 },
    ]);
  });

  it('딱 나누어떨어지면 빈 조각을 만들지 않는다', () => {
    expect(planParts([12 * MB]).map((p) => p.length)).toEqual([6 * MB, 6 * MB]);
  });

  it('3시간 48kbps(64.8MB) 한 파일은 6MB 이하 조각 11개', () => {
    const plan = planParts([64_800_000]);
    expect(plan).toHaveLength(11);
    expect(plan.every((p) => p.length <= PART_BYTES)).toBe(true);
    expect(plan.reduce((a, p) => a + p.length, 0)).toBe(64_800_000);
  });

  it('같은 입력이면 같은 계획, 빈 take는 거부한다', () => {
    expect(planParts([7 * MB, 3])).toEqual(planParts([7 * MB, 3]));
    expect(() => planParts([0])).toThrow();
    expect(() => planParts([])).toThrow();
  });

  it('조각 파일은 Documents/recordings/<id>/parts/<take>-<seq>.aac', () => {
    expect(partFile('abc', { take: 1, seq: 3 })).toBe('recordings/abc/parts/1-3.aac');
  });
});

const same = (x: Uint8Array, y: Uint8Array) =>
  x.length === y.length && x.every((v, i) => v === y[i]);

describe('조각 파일 쓰기', () => {
  const bytes = (n: number, seed: number) => {
    const b = new Uint8Array(n);
    for (let i = 0; i < n; i++) b[i] = (i * 31 + seed) % 251;
    return b;
  };

  it('원본 바이트를 그대로 잘라 쓰고, 이어 붙이면 원본과 같다', async () => {
    const fs = memoryBytes();
    const a = bytes(2 * MB + 300, 1);
    const b = bytes(1000, 7);
    fs.files.set('recordings/r/r-0.aac', a);
    fs.files.set('recordings/r/r-1.aac', b);
    const plan: PartPlan[] = [
      { take: 0, seq: 0, offset: 0, length: MB + 5 },
      { take: 0, seq: 1, offset: MB + 5, length: MB + 295 },
      { take: 1, seq: 0, offset: 0, length: 1000 },
    ];
    await writeParts(fs, 'r', ['recordings/r/r-0.aac', 'recordings/r/r-1.aac'], plan);
    const p0 = fs.files.get('recordings/r/parts/0-0.aac')!;
    const p1 = fs.files.get('recordings/r/parts/0-1.aac')!;
    expect(p0.length + p1.length).toBe(a.length);
    const joined = new Uint8Array(p0.length + p1.length);
    joined.set(p0);
    joined.set(p1, p0.length);
    expect(same(joined, a)).toBe(true);
    expect(same(fs.files.get('recordings/r/parts/1-0.aac')!, b)).toBe(true);
  });

  it('한 번에 1MB보다 많이 읽지 않는다(파일 전체를 메모리에 올리지 않음)', async () => {
    const fs = memoryBytes();
    fs.files.set('t.aac', bytes(PART_BYTES + 10, 3));
    await writeParts(fs, 'r', ['t.aac'], planParts([PART_BYTES + 10]));
    expect(Math.max(...fs.reads)).toBeLessThanOrEqual(READ_BYTES);
    expect(fs.reads.length).toBeGreaterThanOrEqual(7);
    expect(fs.handles.size).toBe(0); // 모든 핸들을 닫았다
  });

  it('이미 맞는 크기로 있는 조각은 다시 쓰지 않는다', async () => {
    const fs = memoryBytes();
    fs.files.set('t.aac', bytes(100, 3));
    const plan = planParts([100]);
    await writeParts(fs, 'r', ['t.aac'], plan);
    fs.reads.length = 0;
    await writeParts(fs, 'r', ['t.aac'], plan);
    expect(fs.reads).toEqual([]);
  });

  it('원본이 계획보다 짧으면 던진다', async () => {
    const fs = memoryBytes();
    fs.files.set('t.aac', bytes(10, 3));
    await expect(
      writeParts(fs, 'r', ['t.aac'], [{ take: 0, seq: 0, offset: 0, length: 20 }]),
    ).rejects.toThrow();
    expect(fs.handles.size).toBe(0);
  });
});

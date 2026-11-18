import { describe, expect, it } from 'vitest';
import { memoryFs, manifestPath, RECORDINGS_DIR } from '../recording/manifest';
import { eraseDevice } from './deviceErase';

describe('이 폰 지우기', () => {
  it('세 가지를 모두 지운다', async () => {
    const done: string[] = [];
    const failed = await eraseDevice({
      recordings: async () => void done.push('recordings'),
      vaultKey: async () => void done.push('vaultKey'),
      appState: () => void done.push('appState'),
    });
    expect(failed).toEqual([]);
    expect(done).toEqual(['recordings', 'vaultKey', 'appState']);
  });

  it('하나가 실패해도 나머지를 계속 지우고 실패한 이름을 돌려준다', async () => {
    const done: string[] = [];
    const failed = await eraseDevice({
      recordings: async () => {
        throw new Error('disk');
      },
      vaultKey: async () => void done.push('vaultKey'),
      appState: () => void done.push('appState'),
    });
    expect(failed).toEqual(['recordings']);
    expect(done).toEqual(['vaultKey', 'appState']);
  });
});

describe('녹음 폴더 지우기(FsPort.removeDir)', () => {
  it('녹음 파일과 manifest를 모두 지우고 다른 폴더는 건드리지 않는다', () => {
    const fs = memoryFs();
    fs.write(manifestPath('a1'), '{}');
    fs.write(`${RECORDINGS_DIR}/a1/parts/0-1.aac`, 'x');
    fs.write(manifestPath('b2'), '{}');
    fs.write('other/keep.txt', 'k');
    fs.removeDir(RECORDINGS_DIR);
    expect(fs.dirs(RECORDINGS_DIR)).toEqual([]);
    expect([...fs.files.keys()]).toEqual(['other/keep.txt']);
    expect(() => fs.removeDir('없는/폴더')).not.toThrow();
  });
});

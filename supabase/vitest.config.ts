import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    testTimeout: 30000,
    hookTimeout: 30000,
    // 파일마다 PGlite(WASM DB)를 여러 개 띄운다. 코어 수만큼 병렬로 돌리면 부하로 느린 시험이 30초를 넘긴다
    maxWorkers: 3,
  },
});

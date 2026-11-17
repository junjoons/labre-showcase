// 비용 장부 처음 설치(D-224). 실행: node --experimental-transform-types scripts/worker/ledger-init.mjs
// 워커는 장부 파일이 없으면 0에서 시작하지 않고 유료 호출을 막는다(cost.ledger_missing). 새 서버에 맥의 장부를 옮기지 않고
// 처음부터 세기로 정했을 때만 이 명령으로 0 장부를 만든다. 이미 있는 장부는 절대 덮어쓰지 않는다.
// 대상: 워커 하루 카운터(LABRE_WORKER_COST_PATH, 기본 .qa/worker-cost.json)와 받아쓰기 누적 원 장부(LABRE_STT_LEDGER_PATH,
// 기본 ~/.labre/stt-ledger.json). 경로 이름 두 개만 .env.local에서 읽는다(다른 값은 읽지 않고, 아무 값도 출력하지 않는다).
// 서버에서는 워커 사용자로 돌린다: sudo -u labre -H node --experimental-transform-types scripts/worker/ledger-init.mjs
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath } from 'node:url';

// services/ 코드의 확장자 없는 import를 .ts로 푼다(dev.mjs와 같은 훅)
register('../../evals/live/browser/hooks.mjs', import.meta.url);
const { costFileFromEnv, initCostFile, WORKER_COST_PATH_ENV } =
  await import('../../services/worker/src/runtime/cost-guard.ts');
const { parseEnvFile } = await import('../../services/worker/src/runtime/worker-env.ts');
const { initKrwLedgerFile, ledgerPathFromEnv, STT_LEDGER_PATH_ENV } =
  await import('../../services/worker/src/stt/ledger.ts');

const root = fileURLToPath(new URL('../../', import.meta.url));
let file = {};
try {
  file = parseEnvFile(readFileSync(`${root}.env.local`, 'utf8'));
} catch {
  // .env.local이 없으면 기본 경로
}
const env = {};
for (const name of [WORKER_COST_PATH_ENV, STT_LEDGER_PATH_ENV]) {
  const value = process.env[name] || file[name];
  if (value) env[name] = value;
}
const cost = initCostFile(costFileFromEnv(env, root));
const stt = initKrwLedgerFile(ledgerPathFromEnv(env));
console.log(`worker-cost: ${cost ? 'created' : 'exists'}`);
console.log(`stt-ledger: ${stt ? 'created' : 'exists'}`);

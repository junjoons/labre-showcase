// 상시 워커 시작 래퍼(launchd가 부른다, D-31). 실행: node --experimental-transform-types scripts/worker/start.mjs
// .env.local을 런타임에 읽어 워커가 쓰는 이름만 process.env에 넣는다. plist에는 비밀이 없다.
// ANTHROPIC_API_KEY는 내보내지 않는다(CLAUDE.md). 필수 이름이 없으면 이름만 알리고 시작하지 않는다(값은 출력하지 않는다).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { installLogTime } from '../../services/worker/src/runtime/log-time.ts';
import {
  NODE_VERSION_EXIT,
  checkNodeVersion,
} from '../../services/worker/src/runtime/node-version.ts';
import { loadWorkerEnv } from '../../services/worker/src/runtime/worker-env.ts';

installLogTime(process.stderr); // D-201: '[worker] ' 줄 앞에 시각
// D-224: Node 24만(26은 --experimental-transform-types가 없어 node가 이 줄 전에 끝난다). 다른 버전이면 사유 코드와 78
const nodeCheck = checkNodeVersion(process.versions.node);
if (!nodeCheck.ok) {
  console.error(`[worker] ${nodeCheck.code}`);
  process.exit(NODE_VERSION_EXIT);
}
const root = fileURLToPath(new URL('../../', import.meta.url));
let text;
try {
  text = readFileSync(`${root}.env.local`, 'utf8');
} catch {
  text = undefined;
}
const loaded = loadWorkerEnv(text);
if (!loaded.ok) {
  console.error(`[worker] env_missing: ${loaded.missing.join(', ')}`);
  process.exit(78);
}
delete process.env.ANTHROPIC_API_KEY;
Object.assign(process.env, loaded.env);
await import('../../services/worker/dev.mjs');

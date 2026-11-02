// pnpm live:e2e 진입점. scripts/live/run.mjs가 키를 환경에 넣고 예산을 잡은 뒤 부른다.
// --dry는 워커·모델·브라우저 없이 앱 쪽 준비만 점검한다(비용 없음).
import { register } from 'node:module';

register('../../../evals/live/browser/hooks.mjs', import.meta.url);
const { main } = await import('./run.ts');
process.exitCode = await main(process.env, process.argv.slice(2));

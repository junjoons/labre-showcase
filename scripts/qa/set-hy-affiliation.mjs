// node scripts/qa/set-hy-affiliation.mjs --user <uuid> --department <문구> | --clear
// D-20: 한 학생의 한양대 학번 선택 학과 문구(school_affiliation_prefs, school=hyu)를 service role로 넣거나 지운다.
// 학생이 동의한 뒤 관제가 돌린다. 키는 환경 변수(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)나 저장소 루트
// .env.local에서 읽는다. labre-dev가 아니면 접속하기 전에 거부한다(assertDevUrl).
// 출력은 성공·실패 코드 한 줄뿐이다. 키, 사용자 id, 학과 문구를 찍지 않는다.
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { assertDevUrl } from '../../supabase/live/ref.ts';
import { validDepartment } from '../../services/worker/src/store/affiliations.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SCHOOL = 'hyu';
const TABLE = 'school_affiliation_prefs';

/**
 * --user <uuid>와 --department <문구> 또는 --clear 하나. 형식이 틀리면 실패 코드다.
 * 문구는 DB check와 같은 조건(1~40자, 앞뒤 공백 없음, 숫자 없음)을 앞뒤 공백을 지운 뒤 본다
 */
export function parseArgs(argv) {
  let user;
  let department;
  let clear = false;
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === '--clear' && !clear) {
      clear = true;
      continue;
    }
    const value = argv[i + 1];
    if (flag === '--user' && user === undefined && typeof value === 'string') user = value;
    else if (flag === '--department' && department === undefined && typeof value === 'string')
      department = value;
    else return { error: 'bad_args' };
    i += 1;
  }
  if (!user || !UUID.test(user)) return { error: 'bad_args' };
  if (clear === (department !== undefined)) return { error: 'bad_args' };
  if (clear) return { user: user.toLowerCase(), department: null };
  const checked = validDepartment(department.trim());
  if (checked === null) return { error: 'bad_department' };
  return { user: user.toLowerCase(), department: checked };
}

/** 한 번 실행한다. 출력 줄과 종료 코드를 돌려준다. fetcher는 시험용이다 */
export async function run(env, argv, fetcher = fetch) {
  const done = (code, result) => ({ code, line: `[set-hy-affiliation] ${result}` });
  const args = parseArgs(argv);
  if ('error' in args) return done(2, `fail: ${args.error}`);
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return done(2, 'fail: missing_env');
  try {
    assertDevUrl(url);
  } catch {
    return done(2, 'fail: not_dev');
  }
  const base = new URL(`/rest/v1/${TABLE}`, url);
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
  };
  let response;
  try {
    if (args.department === null) {
      base.searchParams.set('user_id', `eq.${args.user}`);
      base.searchParams.set('school', `eq.${SCHOOL}`);
      response = await fetcher(base, {
        method: 'DELETE',
        headers: { ...headers, Prefer: 'return=minimal' },
        redirect: 'error',
        signal: AbortSignal.timeout(30_000),
      });
    } else {
      base.searchParams.set('on_conflict', 'user_id,school');
      response = await fetcher(base, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({
          user_id: args.user,
          school: SCHOOL,
          department: args.department,
          updated_at: new Date().toISOString(),
        }),
        redirect: 'error',
        signal: AbortSignal.timeout(30_000),
      });
    }
  } catch {
    return done(1, 'fail: network');
  }
  // 응답 본문은 문구를 되돌려 줄 수 있어 읽지 않는다
  if (!response.ok) return done(1, `fail: http_${response.status}`);
  return done(0, args.department === null ? 'ok: cleared' : 'ok: set');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = resolve(import.meta.dirname, '../..');
  const file = join(root, '.env.local');
  if ((!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) && existsSync(file)) {
    process.loadEnvFile(file);
  }
  const { code, line } = await run(process.env, process.argv.slice(2));
  console.log(line);
  process.exitCode = code;
}

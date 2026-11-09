#!/usr/bin/env node
// 실사용 대화 기록 읽기(읽기 전용). 2026-11 컨트롤타워가 job 임시 폴더에서 쓰던 스크립트를 옮겼다.
// 사용:
//   node scripts/qa/read-chat.mjs --since 2026-11-08T15:40:51Z     기준 시각(UTC) 이후 메시지 전부
//   node scripts/qa/read-chat.mjs --last 40                         최근 메시지 40개
//   node scripts/qa/read-chat.mjs --tasks 6                         최근 작업 6개(상태·단계·비용·목표)
// 키는 저장소 루트 .env.local의 SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY를 이 프로세스에서만 읽는다(출력 안 함).
// labre-dev 전용. 학생 본인 대화이므로 결과는 이 맥 안에서만 보고, 외부(Aside 포함)로 보내지 않는다.
// UUID는 <id>로 가린다. 메시지 본문은 220자에서 자른다(--full이면 자르지 않음).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const env = Object.fromEntries(
  readFileSync(join(root, '.env.local'), 'utf8')
    .split('\n')
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => {
      const i = l.indexOf('=');
      return [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, '')];
    }),
);
if (!/<가림:supabase-ref>/.test(env.SUPABASE_URL ?? '')) {
  console.error('labre-dev가 아니면 읽지 않는다');
  process.exit(2);
}
const args = process.argv.slice(2);
const arg = (n) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : undefined;
};
const full = args.includes('--full');
const h = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` };
const get = async (q) => {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/${q}`, { headers: h });
  if (!r.ok) throw new Error(`${q.split('?')[0]} ${r.status}`);
  return r.json();
};
const mask = (s) => String(s ?? '').replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, '<id>');
const kst = (iso) => new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().slice(5, 19).replace('T', ' ');

if (arg('--tasks')) {
  const n = Number(arg('--tasks')) || 6;
  const rows = await get(`tasks?select=kind,skill,status,steps,cost_usd,goal,created_at,finished_at&order=created_at.desc&limit=${n}`);
  for (const t of rows) {
    console.log(`${kst(t.created_at)} KST kind=${t.kind}${t.skill ? `/${t.skill}` : ''} status=${t.status} steps=${t.steps} cost=${t.cost_usd} goal=${mask(t.goal).slice(0, 120)}`);
  }
  process.exit(0);
}
let q;
if (arg('--since')) q = `messages?select=direction,body,card_ref,created_at,read_at&created_at=gte.${encodeURIComponent(arg('--since'))}&order=created_at.asc&limit=500`;
else q = `messages?select=direction,body,card_ref,created_at,read_at&order=created_at.desc&limit=${Number(arg('--last')) || 40}`;
let rows = await get(q);
if (!arg('--since')) rows = rows.reverse();
for (const m of rows) {
  const who = m.direction === 'in' ? '학생>' : 'Labre';
  const card = m.card_ref ? `[${String(m.card_ref).split(':')[0]}] ` : '';
  const body = mask(m.body).replace(/\n/g, ' / ');
  console.log(`${kst(m.created_at)} KST ${who} ${card}${full ? body : body.slice(0, 220)}`);
}

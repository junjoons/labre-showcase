#!/usr/bin/env node
// Claude Code statusline 명령. 입력 JSON의 rate_limits(5시간·주간 사용률)를 harness/.usage-window.json에 남겨
// 처리량 모드 자동 복귀(harness/mode.mjs)가 읽게 한다. 켜는 법은 harness/README.md "사용률 트리거 켜기"(사용자 승인 필요).
// 사용률은 계정 단위라 어느 세션에서 써도 같은 값이다. 실패해도 상태 줄은 항상 출력한다.
import { appendFileSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const harness = join(root, 'harness');

export function snapshot(input, now = new Date()) {
  const rl = input?.rate_limits;
  const win = (w) =>
    w && typeof w.used_percentage === 'number'
      ? {
          pct: Math.round(w.used_percentage * 10) / 10,
          resetsAt: w.resets_at ? new Date(w.resets_at * 1000).toISOString() : null,
        }
      : null;
  const fiveHour = win(rl?.five_hour);
  const sevenDay = win(rl?.seven_day);
  if (!fiveHour && !sevenDay) return null;
  return { at: now.toISOString(), fiveHour, sevenDay };
}

export function save(snap, dir = harness) {
  const file = join(dir, '.usage-window.json');
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(snap) + '\n');
  renameSync(tmp, file);
  const hist = join(dir, '.usage-window-history.jsonl');
  appendFileSync(hist, JSON.stringify(snap) + '\n');
  try {
    // 기울기 계산에는 최근 몇 시간이면 충분하다
    if (statSync(hist).size > 512 * 1024) {
      const keep = readFileSync(hist, 'utf8').trim().split('\n').slice(-2000).join('\n') + '\n';
      writeFileSync(`${hist}.${process.pid}.tmp`, keep);
      renameSync(`${hist}.${process.pid}.tmp`, hist);
    }
  } catch {}
}

function line(snap) {
  let mode = 'normal';
  try {
    mode = JSON.parse(readFileSync(join(harness, 'mode.json'), 'utf8')).mode === 'throughput' ? 'throughput' : 'normal';
  } catch {}
  const pct = (w) => (w ? `${w.pct}%` : '-');
  return `labre ${mode} · 5h ${pct(snap?.fiveHour)} · 7d ${pct(snap?.sevenDay)}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let snap = null;
  try {
    snap = snapshot(JSON.parse(readFileSync(0, 'utf8') || '{}'));
    if (snap) save(snap);
  } catch {}
  process.stdout.write(line(snap));
}

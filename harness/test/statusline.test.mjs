import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { save, snapshot } from '../../scripts/harness/statusline.mjs';
import { evaluate, loadInputs } from '../mode.mjs';

test('statusline 입력의 rate_limits를 사용률 파일로 남기고 mode.mjs가 그것으로 판정한다', () => {
  const now = new Date('2026-11-09T05:00:00Z');
  const reset = Math.floor(now.getTime() / 1000) + 3600;
  assert.equal(snapshot({ model: {} }, now), null); // 첫 응답 전에는 rate_limits가 없다
  const snap = snapshot({ rate_limits: { five_hour: { used_percentage: 81.26, resets_at: reset }, seven_day: { used_percentage: 20, resets_at: reset + 86400 * 3 } } }, now);
  assert.deepEqual(snap.fiveHour, { pct: 81.3, resetsAt: new Date(reset * 1000).toISOString() });
  const root = mkdtempSync(join(tmpdir(), 'labre-sl-'));
  mkdirSync(join(root, 'harness'));
  save(snap, join(root, 'harness'));
  save(snap, join(root, 'harness'));
  const inputs = loadInputs(root);
  assert.equal(inputs.history.length, 2);
  const r = evaluate({ ...inputs, mode: { mode: 'throughput', since: now.toISOString() }, now });
  assert.match(r.reasons.join(), /5시간 81.3%/);
});

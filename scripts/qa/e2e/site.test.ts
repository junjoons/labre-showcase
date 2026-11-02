// 실행: node --experimental-transform-types --test scripts/qa/e2e/site.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SITE_ORIGIN, createSite, parseReport } from './site.ts';

function route(url: string, method: string, post: string | null = null) {
  const out: (number | 'abort')[] = [];
  return {
    out,
    route: {
      request: () => ({ url: () => url, method: () => method, postData: () => post }),
      fulfill: async (r: { status: number }) => void out.push(r.status),
      abort: async () => void out.push('abort'),
    },
  };
}

test('업로드 페이지는 GET으로 제공하고 방문을 센다', async () => {
  const site = createSite('<html>');
  const r = route(`${SITE_ORIGIN}/upload`, 'GET');
  await site.handle(r.route);
  assert.deepEqual(r.out, [200]);
  assert.equal(site.visits.length, 1);
});

test('페이지가 알린 파일을 기록하고 깨진 보고는 400', async () => {
  const site = createSite('');
  const ok = route(
    `${SITE_ORIGIN}/report`,
    'POST',
    JSON.stringify({ name: 'a.txt', size: 1, text: 'x' }),
  );
  await site.handle(ok.route);
  const bad = route(`${SITE_ORIGIN}/report`, 'POST', '{nope');
  await site.handle(bad.route);
  assert.deepEqual([ok.out, bad.out], [[204], [400]]);
  assert.deepEqual(site.reports, [{ name: 'a.txt', size: 1, text: 'x' }]);
});

test('다른 출처는 막고 모르는 경로는 404', async () => {
  const site = createSite('');
  const other = route('https://evil.example/upload', 'GET');
  await site.handle(other.route);
  const unknown = route(`${SITE_ORIGIN}/admin`, 'GET');
  await site.handle(unknown.route);
  assert.deepEqual([other.out, unknown.out], [['abort'], [404]]);
});

test('보고 모양과 크기를 검사한다', () => {
  assert.equal(parseReport(null), null);
  assert.equal(parseReport(JSON.stringify({ name: 1, size: 1, text: '' })), null);
  assert.equal(parseReport(JSON.stringify({ name: 'a', size: 1, text: 'x'.repeat(70_000) })), null);
});

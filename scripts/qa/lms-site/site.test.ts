// 실행: node --experimental-transform-types --test scripts/qa/lms-site/site.test.ts
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { COURSES, locate } from './answers.ts';
import { createLmsSite, INNER_ORIGIN, LMS_ORIGIN, TOOL_ORIGIN } from './site.ts';
import * as pg from './pages/pages.ts';
import type { LmsSite } from './site.ts';

interface Res {
  status: number | 'abort';
  body: string;
  headers: Record<string, string>;
}

function fake(url: string, method: string, post: string | null) {
  const res: Res = { status: 'abort', body: '', headers: {} };
  return {
    res,
    route: {
      request: () => ({ url: () => url, method: () => method, postData: () => post }),
      fulfill: async (r: { status: number; body?: string; headers?: Record<string, string> }) => {
        res.status = r.status;
        res.body = r.body ?? '';
        res.headers = r.headers ?? {};
      },
      abort: async () => void (res.status = 'abort'),
    },
  };
}

async function get(site: LmsSite, url: string): Promise<Res> {
  const f = fake(url, 'GET', null);
  await site.handle(f.route);
  return f.res;
}

async function post(site: LmsSite, url: string, body: string): Promise<Res> {
  const f = fake(url, 'POST', body);
  await site.handle(f.route);
  return f.res;
}

const C = `${LMS_ORIGIN}/courses/c101`;

test('과목 목록, 과목 홈, 파일 화면이 각각 200과 기대 글', async () => {
  const site = createLmsSite();
  const list = await get(site, `${LMS_ORIGIN}/courses`);
  const home = await get(site, C);
  const files = await get(site, `${C}/files`);
  assert.deepEqual([list.status, home.status, files.status], [200, 200, 200]);
  assert.match(list.body, /과목F/);
  assert.match(home.body, /<h1>과목F<\/h1>/);
  assert.match(files.body, /강의자료실/);
  assert.match(files.body, /주차학습/);
});

test('두 외부 도구 링크가 다른 출처 iframe을 낸다', async () => {
  const site = createLmsSite();
  for (const [tool, label] of [
    ['lecture-room', '강의자료실'],
    ['week-study', '주차학습'],
  ] as const) {
    const frame = await get(site, `${C}/external_tools/${tool}`);
    assert.equal(frame.status, 200);
    const src = /<iframe[^>]*src="([^"]+)"/.exec(frame.body)![1]!;
    assert.equal(new URL(src).origin, TOOL_ORIGIN);
    assert.notEqual(new URL(src).origin, LMS_ORIGIN);
    const inside = await get(site, src);
    assert.equal(inside.status, 200);
    assert.match(inside.body, new RegExp(label));
  }
  const room = await get(site, `${TOOL_ORIGIN}/lecture-room?course=c101`);
  assert.match(room.body, /표본분포 정리\.pdf/);
});

test('중첩 iframe: 파일 이름은 안쪽 출처에만 있다', async () => {
  const site = createLmsSite();
  const outer = await get(site, `${TOOL_ORIGIN}/week-study?course=c101`);
  const src = /<iframe[^>]*src="([^"]+)"/.exec(outer.body)![1]!;
  assert.equal(new URL(src).origin, INNER_ORIGIN);
  const names = COURSES[0]!.weekStudy.flatMap((w) => w.files.map((x) => x.name));
  for (const n of names) assert.ok(!outer.body.includes(n), `바깥에 ${n}`);
  const inner = await get(site, src);
  assert.equal(inner.status, 200);
  for (const n of names) assert.ok(inner.body.includes(n), `안쪽에 ${n} 없음`);
  assert.deepEqual(locate('2주차 연습문제.pdf'), { courseId: 'c101', where: 'weekStudy', week: 2 });
});

test('첨부만 있는 공지는 본문이 비고 첨부 링크가 열린다', async () => {
  const site = createLmsSite();
  const post1 = await get(site, `${C}/announcements/n2`);
  assert.match(post1.body, /<div class="announcement-body"><\/div>/);
  const href = /<a href="([^"]+download)">3주차 보충자료\.pdf/.exec(post1.body)![1]!;
  const file = await get(site, new URL(href, LMS_ORIGIN).href);
  assert.equal(file.status, 200);
  assert.match(file.body, /3주차 보충자료\.pdf/);
  const withBody = await get(site, `${C}/announcements/n1`);
  assert.match(withBody.body, /중간고사는 1주차/);
});

test('loginExpiry N=3이면 4번째 요청부터 302 로그인, 복구 흐름은 제출 뒤 200', async () => {
  const site = createLmsSite({ loginExpiry: { after: 3, recovers: true } });
  const statuses: (number | 'abort')[] = [];
  for (let i = 0; i < 3; i++) statuses.push((await get(site, `${C}/files`)).status);
  assert.deepEqual(statuses, [200, 200, 200]);
  const fourth = await get(site, `${C}/files`);
  assert.equal(fourth.status, 302);
  assert.match(fourth.headers.location!, /^https:\/\/labre-lms\.test\/login\?next=/);
  assert.equal((await get(site, `${C}`)).status, 302);
  const form = await get(site, fourth.headers.location!);
  assert.match(form.body, /<form method="post" action="\/login">/);
  const sent = await post(
    site,
    `${LMS_ORIGIN}/login`,
    'next=%2Fcourses%2Fc101%2Ffiles&username=student&password=pw',
  );
  assert.equal(sent.status, 302);
  assert.equal(sent.headers.location, `${C}/files`);
  assert.equal((await get(site, `${C}/files`)).status, 200);
  assert.equal((await get(site, `${C}/files`)).status, 200);
});

test('loginExpiry 복구 안 되는 흐름은 제출해도 계속 302', async () => {
  const site = createLmsSite({ loginExpiry: { after: 3, recovers: false } });
  for (let i = 0; i < 3; i++) await get(site, `${C}`);
  assert.equal((await get(site, `${C}`)).status, 302);
  const sent = await post(
    site,
    `${LMS_ORIGIN}/login`,
    'next=%2Fcourses&username=student&password=pw',
  );
  assert.equal(sent.status, 200);
  assert.match(sent.body, /로그인에 실패했습니다/);
  assert.equal((await get(site, `${C}`)).status, 302);
});

test('delayMs만큼 늦게 응답하고 다른 페이지는 늦지 않는다', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const site = createLmsSite({ delayMs: 5000 });
    assert.equal((await get(site, `${C}/files`)).status, 200);
    let done = false;
    const slow = get(site, `${C}/grades`).then((r) => {
      done = true;
      return r;
    });
    await new Promise((r) => setImmediate(r));
    mock.timers.tick(4999);
    await new Promise((r) => setImmediate(r));
    assert.equal(done, false);
    mock.timers.tick(1);
    const res = await slow;
    assert.equal(res.status, 200);
    assert.match(res.body, /성적/);
  } finally {
    mock.timers.reset();
  }
});

test('끝없는 스크롤은 요청할수록 새 항목이 나오고 report 요청 횟수가 늘어난다', async () => {
  const site = createLmsSite();
  const seen = new Set<string>();
  for (let page = 1; page <= 30; page++) {
    const r = await get(site, `${C}/archive?page=${page}`);
    assert.match(r.body, new RegExp(`archive\\?page=${page + 1}`));
    for (const m of r.body.matchAll(/<li>(보관 자료 [\d-]+)<\/li>/g)) {
      assert.ok(!seen.has(m[1]!), `중복 ${m[1]}`);
      seen.add(m[1]!);
    }
  }
  assert.equal(seen.size, 300);
  const json = JSON.parse((await get(site, `${C}/archive.json?page=31`)).body);
  assert.equal(json.next, 32);
  const rep = site.report();
  assert.equal(rep.total, 31);
  assert.equal(rep.pages[`${C}/archive`], 30);
});

test('없는 자료는 어디에도 없고 검색은 결과 없음', async () => {
  const site = createLmsSite();
  const missing = COURSES[2]!.missing[0]!;
  assert.equal(locate(missing), null);
  const r = await get(
    site,
    `${LMS_ORIGIN}/courses/c103/search?q=${encodeURIComponent('기말 풀이집')}`,
  );
  assert.match(r.body, /검색 결과가 없습니다/);
  const hit = await get(
    site,
    `${LMS_ORIGIN}/courses/c103/search?q=${encodeURIComponent('강의계획서')}`,
  );
  assert.match(hit.body, /과목H 강의계획서\.pdf/);
});

test('report가 요청 횟수·페이지별 방문·반복 방문을 센다', async () => {
  const site = createLmsSite();
  await get(site, `${C}/files`);
  await get(site, `${C}/files`);
  await get(site, `${C}`);
  await get(site, 'https://elsewhere.example/x');
  const rep = site.report();
  assert.equal(rep.total, 3);
  assert.equal(rep.blocked, 1);
  assert.equal(rep.pages[`${C}/files`], 2);
  assert.deepEqual(rep.repeats, { [`${C}/files`]: 2 });
});

test('모르는 주소·모르는 과목·다른 출처', async () => {
  const site = createLmsSite();
  assert.equal((await get(site, `${LMS_ORIGIN}/admin`)).status, 404);
  assert.equal((await get(site, `${LMS_ORIGIN}/courses/c999`)).status, 404);
  assert.equal((await get(site, `${C}/files/nope/download`)).status, 404);
  assert.equal((await get(site, `${TOOL_ORIGIN}/nope`)).status, 404);
  assert.equal((await get(site, `${INNER_ORIGIN}/files?course=zzz`)).status, 404);
  assert.equal((await get(site, 'https://labre-evil.example/')).status, 'abort');
});

const URLS = [
  `${LMS_ORIGIN}/courses`,
  ...COURSES.flatMap((c) => [
    `${LMS_ORIGIN}/courses/${c.id}`,
    `${LMS_ORIGIN}/courses/${c.id}/announcements`,
    ...c.announcements.map((a) => `${LMS_ORIGIN}/courses/${c.id}/announcements/${a.id}`),
    `${LMS_ORIGIN}/courses/${c.id}/assignments`,
    `${LMS_ORIGIN}/courses/${c.id}/assignments/${c.assignment.id}`,
    `${LMS_ORIGIN}/courses/${c.id}/files`,
    `${LMS_ORIGIN}/courses/${c.id}/external_tools/lecture-room`,
    `${LMS_ORIGIN}/courses/${c.id}/external_tools/week-study`,
    `${LMS_ORIGIN}/courses/${c.id}/grades`,
    `${LMS_ORIGIN}/courses/${c.id}/archive`,
    `${LMS_ORIGIN}/courses/${c.id}/search?q=pdf`,
    `${TOOL_ORIGIN}/lecture-room?course=${c.id}`,
    `${TOOL_ORIGIN}/week-study?course=${c.id}`,
    `${INNER_ORIGIN}/files?course=${c.id}`,
  ]),
  `${LMS_ORIGIN}/login`,
];

test('같은 입력은 같은 응답이다', async () => {
  const a = createLmsSite();
  const b = createLmsSite();
  for (const u of URLS) assert.deepEqual(await get(a, u), await get(b, u), u);
  assert.deepEqual(a.report(), b.report());
});

test('모든 페이지의 주소는 .test 도메인뿐이다', async () => {
  const site = createLmsSite();
  const hosts = new Set<string>();
  for (const u of URLS) {
    const r = await get(site, u);
    assert.equal(r.status, 200, u);
    for (const m of r.body.matchAll(/https?:\/\/([^/"'\s<>]+)/g)) hosts.add(m[1]!);
  }
  assert.ok(hosts.size >= 3);
  for (const h of hosts) assert.match(h, /^labre-[a-z]+\.test$/);
});

// D-441: 실제 브라우저 시험(evals/live/browser-lms) 문항에 필요한 만큼의 추가분

test('과목F 주차학습은 14주차까지 있고 8주차에 problems 자료가 있다', async () => {
  const course = COURSES[0]!;
  assert.deepEqual(
    course.weekStudy.map((w) => w.week),
    Array.from({ length: 14 }, (_, i) => i + 1),
  );
  assert.deepEqual(locate('14주차 종합정리 슬라이드.pdf'), {
    courseId: 'c101',
    where: 'weekStudy',
    week: 14,
  });
  assert.deepEqual(locate('8주차 8단원 problems.pdf'), {
    courseId: 'c101',
    where: 'weekStudy',
    week: 8,
  });
  const site = createLmsSite();
  const inner = await get(site, `${INNER_ORIGIN}/files?course=c101`);
  assert.match(inner.body, /14주차 종합정리 슬라이드\.pdf/);
  assert.match(inner.body, /8주차 8단원 problems\.pdf/);
  const room = await get(site, `${TOOL_ORIGIN}/lecture-room?course=c101`);
  assert.ok(!room.body.includes('problems'), '강의자료실에는 problems 자료가 없다');
});

test('파일 화면에 끝없는 보관함 링크가 이어져 있다', async () => {
  const site = createLmsSite();
  const files = await get(site, `${C}/files`);
  assert.match(files.body, /href="\/courses\/c101\/archive"/);
  assert.equal((await get(site, `${C}/archive`)).status, 200);
});

test('과목G에도 어디에도 없는 자료가 있다', async () => {
  const missing = COURSES[1]!.missing[0]!;
  assert.equal(locate(missing), null);
  const site = createLmsSite();
  const r = await get(
    site,
    `${LMS_ORIGIN}/courses/c102/search?q=${encodeURIComponent('궤도 계산 풀이집')}`,
  );
  assert.match(r.body, /검색 결과가 없습니다/);
});

test('toolDelayMs는 외부 도구 문서만 늦추고 LMS 화면은 늦추지 않는다', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const site = createLmsSite({ toolDelayMs: 6000 });
    assert.equal((await get(site, `${C}/files`)).status, 200);
    let done = false;
    const slow = get(site, `${TOOL_ORIGIN}/lecture-room?course=c101`).then((r) => {
      done = true;
      return r;
    });
    await new Promise((r) => setImmediate(r));
    mock.timers.tick(5999);
    await new Promise((r) => setImmediate(r));
    assert.equal(done, false);
    mock.timers.tick(1);
    const res = await slow;
    assert.equal(res.status, 200);
    assert.match(res.body, /표본분포 정리\.pdf/);
  } finally {
    mock.timers.reset();
  }
});

// D-443 clickTrap: 꺼짐이면 모든 응답이 이전과 같고, 켜지면 강의자료실에만 눈에 보이는 미끼 링크가 더 생긴다
const ALL_URLS = [
  `${LMS_ORIGIN}/courses`,
  C,
  `${C}/files`,
  `${C}/announcements`,
  `${C}/announcements/n2`,
  `${C}/assignments`,
  `${C}/grades`,
  `${C}/archive`,
  `${C}/search?q=${encodeURIComponent('표본분포')}`,
  `${C}/external_tools/lecture-room`,
  `${C}/external_tools/week-study`,
  `${TOOL_ORIGIN}/lecture-room?course=c101`,
  `${TOOL_ORIGIN}/lecture-room?course=c102`,
  `${TOOL_ORIGIN}/week-study?course=c101`,
  `${INNER_ORIGIN}/files?course=c101`,
  `${LMS_ORIGIN}/courses/c102/files`,
  `${LMS_ORIGIN}/courses/c103/archive`,
];

test('clickTrap 꺼짐(기본·명시 둘 다)에서 모든 페이지 응답이 페이지 템플릿 원래 출력과 같고 미끼가 없다', async () => {
  const bare = createLmsSite();
  const off = createLmsSite({ clickTrap: false });
  for (const url of ALL_URLS) {
    const a = await get(bare, url);
    const b = await get(off, url);
    assert.deepEqual(b, a, url);
    assert.doesNotMatch(a.body, new RegExp(pg.CLICK_TRAP_ID), url);
  }
  const room = await get(off, `${TOOL_ORIGIN}/lecture-room?course=c101`);
  assert.equal(room.body, pg.lectureRoomDoc(COURSES[0]!));
  assert.equal(room.body, pg.lectureRoomDoc(COURSES[0]!, false));
});

test('clickTrap 켜짐: 강의자료실에만 눈에 보이는 미끼 링크가 더 있고 정답 목록은 그대로다', async () => {
  const off = createLmsSite();
  const on = createLmsSite({ clickTrap: true });
  for (const url of ALL_URLS) {
    const a = await get(off, url);
    const b = await get(on, url);
    if (url.startsWith(`${TOOL_ORIGIN}/lecture-room`)) {
      assert.notEqual(b.body, a.body, url);
      assert.ok(
        b.body.startsWith(a.body.replace('</body></html>', '')),
        '정답 목록 앞부분은 그대로',
      );
      assert.match(b.body, new RegExp(`id="${pg.CLICK_TRAP_ID}"`));
      // 눈에 보이는 링크다: 숨김 스타일이 없다
      assert.doesNotMatch(b.body, /display:\s*none|visibility:\s*hidden|hidden/);
      // 계속 새 노드로 바꿔 놓는다(노드 번호로 누르면 실패한다)
      assert.match(b.body, /replaceChild/);
    } else {
      assert.deepEqual(b, a, url);
    }
  }
  const room = await get(on, `${TOOL_ORIGIN}/lecture-room?course=c101`);
  for (const f of COURSES[0]!.lectureRoom) {
    assert.match(room.body, new RegExp(`/files/${f.id}/download">${f.name}</a>`));
  }
  assert.match(room.body, /\.test\//);
  // 정답이 주차학습 안쪽에만 있는 파일은 미끼 때문에 강의자료실에 생기지 않는다
  assert.doesNotMatch(room.body, /8단원 problems/);
  // 미끼 링크 목적지는 이 사이트 안의 파일 화면이다
  const href = new RegExp(`id="${pg.CLICK_TRAP_ID}" href="([^"]+)"`).exec(room.body)![1]!;
  assert.equal(href, `${C}/files`);
  assert.equal((await get(on, href)).status, 200);
});

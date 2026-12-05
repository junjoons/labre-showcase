// 가짜 LMS 사이트를 맥에서 제공한다. Kernel 브라우저에 CDP로 붙은 context.route가 이 핸들러를 부른다.
// 출처는 모두 인터넷에 없는 .test 도메인이다. e2e/site.ts와 같은 방식(RouteLike, fulfill·abort).
import { allFiles, courseById, COURSES } from './answers.ts';
import * as p from './pages/pages.ts';

export const LMS_ORIGIN = p.LMS_ORIGIN;
export const TOOL_ORIGIN = p.TOOL_ORIGIN;
export const INNER_ORIGIN = p.INNER_ORIGIN;

/** Playwright Route의 쓰는 부분만. 시험은 가짜를 넣는다 */
export interface RouteLike {
  request(): { url(): string; method(): string; postData(): string | null };
  fulfill(response: {
    status: number;
    contentType?: string;
    body?: string;
    headers?: Record<string, string>;
  }): Promise<void>;
  abort(): Promise<void>;
}

export interface LmsSiteOptions {
  /** 성적 화면(/courses/:id/grades)이 이만큼(ms) 늦게 응답한다. 기본 0 */
  delayMs?: number;
  /** 외부 도구(교차 출처·중첩 안쪽) 문서가 이만큼(ms) 늦게 응답한다. 기본 0 */
  toolDelayMs?: number;
  /** LMS 요청이 after번을 넘으면(after+1번째부터) 로그인 화면으로 302. recovers면 로그인 제출로 복구된다 */
  loginExpiry?: { after: number; recovers: boolean };
  /**
   * 클릭 실패 미끼(D-443). 켜면 강의자료실 도구 화면에 눈에 보이는 링크 하나가 더 생기고, 그 링크는 계속 새 노드로 바뀌어
   * 운영 어댑터(노드 번호로 누른다)의 클릭이 실패한다. 기본 꺼짐이고, 꺼진 사이트의 모든 응답은 이전과 같다
   */
  clickTrap?: boolean;
}

export interface LmsReport {
  /** 허용 출처에 온 요청 수 */
  total: number;
  /** 허용 밖 출처로 막은 요청 수 */
  blocked: number;
  /** 출처+경로별 방문 횟수 */
  pages: Record<string, number>;
  /** 같은 주소(쿼리 포함)를 두 번 이상 GET한 횟수 */
  repeats: Record<string, number>;
}

const HTML = 'text/html; charset=utf-8';

export function createLmsSite(opts: LmsSiteOptions = {}) {
  const delayMs = opts.delayMs ?? 0;
  const toolDelayMs = opts.toolDelayMs ?? 0;
  const expiry = opts.loginExpiry;
  const clickTrap = opts.clickTrap ?? false;
  let lmsPageRequests = 0;
  let recovered = false;
  let total = 0;
  let blocked = 0;
  const pages: Record<string, number> = {};
  const gets: Record<string, number> = {};

  const html = (route: RouteLike, body: string) =>
    route.fulfill({ status: 200, contentType: HTML, body });
  const notFound = (route: RouteLike) =>
    route.fulfill({ status: 404, contentType: 'text/plain', body: 'not found' });

  async function tool(route: RouteLike, path: string, q: URLSearchParams) {
    const c = courseById(q.get('course') ?? '');
    if (!c) return notFound(route);
    if (path === '/lecture-room') return html(route, p.lectureRoomDoc(c, clickTrap));
    if (path === '/week-study') return html(route, p.weekStudyOuterDoc(c));
    return notFound(route);
  }

  async function inner(route: RouteLike, path: string, q: URLSearchParams) {
    const c = courseById(q.get('course') ?? '');
    if (path === '/files' && c) return html(route, p.weekStudyInnerDoc(c));
    return notFound(route);
  }

  async function login(route: RouteLike, method: string, url: URL, post: string | null) {
    if (method === 'GET')
      return html(route, p.loginPage(url.searchParams.get('next') ?? '/courses'));
    const form = new URLSearchParams(post ?? '');
    const next = form.get('next') ?? '';
    const safe = next.startsWith('/') && !next.startsWith('//') ? next : '/courses';
    if (expiry?.recovers && form.get('username') && form.get('password')) {
      recovered = true;
      return route.fulfill({ status: 302, headers: { location: `${LMS_ORIGIN}${safe}` } });
    }
    return html(route, p.loginPage(safe, '로그인에 실패했습니다.'));
  }

  async function lms(route: RouteLike, method: string, url: URL, post: string | null) {
    const path = url.pathname;
    if (path === '/login' && (method === 'GET' || method === 'POST')) {
      return login(route, method, url, post);
    }
    lmsPageRequests += 1;
    if (expiry && !recovered && lmsPageRequests > expiry.after) {
      const next = encodeURIComponent(path + url.search);
      return route.fulfill({
        status: 302,
        headers: { location: `${LMS_ORIGIN}/login?next=${next}` },
      });
    }
    if (method !== 'GET') return notFound(route);
    if (path === '/' || path === '/courses') return html(route, p.courseList(COURSES));
    const m = /^\/courses\/([^/]+)(?:\/(.*))?$/.exec(path);
    const c = m && courseById(m[1]!);
    if (!m || !c) return notFound(route);
    const rest = m[2] ?? '';
    if (rest === '') return html(route, p.courseHome(c));
    if (rest === 'announcements') return html(route, p.announcementList(c));
    const ann = /^announcements\/([^/]+)$/.exec(rest);
    if (ann) {
      const i = c.announcements.findIndex((a) => a.id === ann[1]);
      return i < 0 ? notFound(route) : html(route, p.announcementPost(c, i));
    }
    if (rest === 'assignments') return html(route, p.assignmentList(c));
    if (rest === `assignments/${c.assignment.id}`) return html(route, p.assignmentPage(c));
    if (rest === 'files') return html(route, p.filesPage(c));
    if (rest === 'external_tools/lecture-room')
      return html(route, p.toolFrame(c, 'lecture-room', '강의자료실'));
    if (rest === 'external_tools/week-study')
      return html(route, p.toolFrame(c, 'week-study', '주차학습'));
    const dl = /^files\/([^/]+)\/download$/.exec(rest);
    if (dl) {
      const file = allFiles(c).find((x) => x.id === dl[1]);
      return file ? html(route, p.downloadPage(file.name)) : notFound(route);
    }
    if (rest === 'grades') {
      if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
      return html(route, p.gradesPage(c));
    }
    if (rest === 'archive' || rest === 'archive.json') {
      const n = Number(url.searchParams.get('page') ?? '1');
      const page = Number.isInteger(n) && n >= 1 ? n : 1;
      if (rest === 'archive.json') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: p.archiveJson(page),
        });
      }
      return html(route, p.archivePage(c, page));
    }
    if (rest === 'search') {
      const q = (url.searchParams.get('q') ?? '').trim();
      const hits = q === '' ? [] : allFiles(c).filter((x) => x.name.includes(q));
      return html(route, p.searchPage(c, q, hits));
    }
    return notFound(route);
  }

  /** 이 사이트의 세 출처 요청만 받는다. 나머지는 막는다 */
  async function handle(route: RouteLike): Promise<void> {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    if (url.origin !== LMS_ORIGIN && url.origin !== TOOL_ORIGIN && url.origin !== INNER_ORIGIN) {
      blocked += 1;
      return route.abort();
    }
    total += 1;
    const key = url.origin + url.pathname;
    pages[key] = (pages[key] ?? 0) + 1;
    if (method === 'GET') gets[url.href] = (gets[url.href] ?? 0) + 1;
    if (url.origin === LMS_ORIGIN) return lms(route, method, url, request.postData());
    if (method !== 'GET') return notFound(route);
    if (toolDelayMs > 0) await new Promise((r) => setTimeout(r, toolDelayMs));
    return url.origin === TOOL_ORIGIN
      ? tool(route, url.pathname, url.searchParams)
      : inner(route, url.pathname, url.searchParams);
  }

  function report(): LmsReport {
    const repeats: Record<string, number> = {};
    for (const [href, n] of Object.entries(gets)) if (n > 1) repeats[href] = n;
    return { total, blocked, pages: { ...pages }, repeats };
  }

  return { origin: LMS_ORIGIN, handle, report };
}

export type LmsSite = ReturnType<typeof createLmsSite>;

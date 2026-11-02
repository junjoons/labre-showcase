// 시험 페이지를 맥에서 제공한다. Kernel 브라우저에 CDP로 붙은 context.route가 이 핸들러를 부른다.
// 페이지는 실제 인터넷에 없고(.test 도메인), 올라온 파일은 페이지가 직접 읽어 /report로 알린다.

export const SITE_ORIGIN = 'https://labre-e2e.test';
export const UPLOAD_PATH = '/upload';
const REPORT_PATH = '/report';
const MAX_REPORT_BYTES = 64 * 1024;

export interface PageReport {
  name: string;
  size: number;
  text: string;
}

/** Playwright Route의 쓰는 부분만. 시험은 가짜를 넣는다 */
export interface RouteLike {
  request(): { url(): string; method(): string; postData(): string | null };
  fulfill(response: { status: number; contentType?: string; body?: string }): Promise<void>;
  abort(): Promise<void>;
}

export function parseReport(raw: string | null): PageReport | null {
  if (raw === null || raw.length > MAX_REPORT_BYTES) return null;
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    if (typeof v.name !== 'string' || typeof v.size !== 'number' || typeof v.text !== 'string') {
      return null;
    }
    return { name: v.name, size: v.size, text: v.text };
  } catch {
    return null;
  }
}

export function createSite(html: string) {
  const reports: PageReport[] = [];
  const visits: string[] = [];

  /** 이 출처의 요청만 받는다. 모르는 경로와 방법은 막는다 */
  async function handle(route: RouteLike): Promise<void> {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== SITE_ORIGIN) return route.abort();
    if (request.method() === 'GET' && url.pathname === UPLOAD_PATH) {
      visits.push(url.pathname);
      return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html });
    }
    if (request.method() === 'POST' && url.pathname === REPORT_PATH) {
      const report = parseReport(request.postData());
      if (!report) return route.fulfill({ status: 400, body: 'bad report' });
      reports.push(report);
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ status: 404, contentType: 'text/plain', body: 'not found' });
  }

  return { handle, reports, visits };
}

export type Site = ReturnType<typeof createSite>;

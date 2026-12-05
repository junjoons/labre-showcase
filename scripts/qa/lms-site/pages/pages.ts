// 페이지 HTML 템플릿. Canvas 모양을 흉내 낸 지어낸 화면이다.
import type { AnswerCourse, AnswerFile } from '../answers.ts';

export const LMS_ORIGIN = 'https://labre-lms.test';
export const TOOL_ORIGIN = 'https://labre-tool.test';
export const INNER_ORIGIN = 'https://labre-files.test';
export const ARCHIVE_PER_PAGE = 10;

export function esc(s: string): string {
  return s.replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!,
  );
}

export function layout(title: string, body: string): string {
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${esc(title)}</title></head><body><div id="application"><nav id="breadcrumbs"><a href="/courses">내 과목</a></nav><div id="content"><h1>${esc(title)}</h1>${body}</div></div></body></html>`;
}

const links = (items: [string, string][]) =>
  `<ul>${items.map(([href, text]) => `<li><a href="${esc(href)}">${esc(text)}</a></li>`).join('')}</ul>`;

export const loginPage = (next: string, error?: string) =>
  layout(
    '로그인',
    `${error ? `<p class="ic-flash-error">${esc(error)}</p>` : ''}<form method="post" action="/login"><input type="hidden" name="next" value="${esc(next)}"><label>아이디<input name="username"></label><label>비밀번호<input name="password" type="password"></label><button type="submit">로그인</button></form>`,
  );

export const courseList = (courses: AnswerCourse[]) =>
  layout('내 과목', links(courses.map((c) => [`/courses/${c.id}`, c.name])));

export const courseHome = (c: AnswerCourse) =>
  layout(
    c.name,
    links([
      [`/courses/${c.id}/announcements`, '공지사항'],
      [`/courses/${c.id}/assignments`, '과제'],
      [`/courses/${c.id}/files`, '파일'],
      [`/courses/${c.id}/grades`, '성적'],
      [`/courses/${c.id}/archive`, '자료 보관함'],
      [`/courses/${c.id}/search`, '자료 검색'],
    ]),
  );

export const announcementList = (c: AnswerCourse) =>
  layout(
    `${c.name}: 공지사항`,
    links(c.announcements.map((a) => [`/courses/${c.id}/announcements/${a.id}`, a.title])),
  );

export const announcementPost = (c: AnswerCourse, i: number) => {
  const a = c.announcements[i]!;
  const att = a.attachments.length
    ? `<ul class="attachments">${a.attachments
        .map((x) => `<li><a href="/courses/${c.id}/files/${x.id}/download">${esc(x.name)}</a></li>`)
        .join('')}</ul>`
    : '';
  return layout(a.title, `<div class="announcement-body">${esc(a.body)}</div>${att}`);
};

export const assignmentList = (c: AnswerCourse) =>
  layout(
    `${c.name}: 과제`,
    links([[`/courses/${c.id}/assignments/${c.assignment.id}`, c.assignment.title]]),
  );

export const assignmentPage = (c: AnswerCourse) =>
  layout(c.assignment.title, `<p>제출 기한은 이번 학기 말입니다.</p>`);

/** 파일 화면: 파일은 없고 외부 도구 링크 둘과 끝없는 보관함 링크가 있다 */
export const filesPage = (c: AnswerCourse) =>
  layout(
    `${c.name}: 파일`,
    links([
      [`/courses/${c.id}/external_tools/lecture-room`, '강의자료실'],
      [`/courses/${c.id}/external_tools/week-study`, '주차학습'],
      [`/courses/${c.id}/archive`, '자료 보관함'],
    ]),
  );

export const toolFrame = (c: AnswerCourse, tool: 'lecture-room' | 'week-study', title: string) =>
  layout(
    `${c.name}: ${title}`,
    `<iframe id="tool_content" title="${esc(title)}" width="100%" height="600" src="${TOOL_ORIGIN}/${tool}?course=${c.id}"></iframe>`,
  );

const toolDoc = (title: string, body: string) =>
  `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${esc(title)}</title></head><body><h1>${esc(title)}</h1>${body}</body></html>`;

const fileLinks = (c: AnswerCourse, files: AnswerFile[]) =>
  `<ul>${files.map((x) => `<li><a href="${LMS_ORIGIN}/courses/${c.id}/files/${x.id}/download">${esc(x.name)}</a></li>`).join('')}</ul>`;

/**
 * 클릭 실패 미끼(D-443, 옵션 clickTrap). 눈에 보이는 링크 하나가 목록 밖에 있지만 0.4초마다 같은 모양의 새 노드로 바뀐다.
 * 운영 어댑터의 click은 read_page가 준 노드 번호(backendNodeId)로 CDP를 부르므로, 에이전트가 화면을 읽은 뒤 누를 때쯤
 * 그 노드는 문서에서 떨어져 있어 DOM 호출이 바로 실패한다(도구 결과 error). 덮개 방식은 좌표 클릭이라 실패하지 않고 느려서 쓰지 않는다.
 * 정답 파일 링크와 목록은 건드리지 않는다.
 */
export const CLICK_TRAP_ID = 'new-materials';
const clickTrapBlock = (c: AnswerCourse) =>
  `<p id="${CLICK_TRAP_ID}-slot"><a id="${CLICK_TRAP_ID}" href="${LMS_ORIGIN}/courses/${c.id}/files">새로 올라온 자료 모음 보기</a></p><script>(function(){var s=document.getElementById('${CLICK_TRAP_ID}-slot');setInterval(function(){var a=s.firstChild;s.replaceChild(a.cloneNode(true),a)},400)})();</script>`;

export const lectureRoomDoc = (c: AnswerCourse, clickTrap = false) =>
  toolDoc('강의자료실', fileLinks(c, c.lectureRoom) + (clickTrap ? clickTrapBlock(c) : ''));

/** 바깥에는 주차 제목과 iframe만 있다. 파일 이름은 안쪽 출처에만 있다 */
export const weekStudyOuterDoc = (c: AnswerCourse) =>
  toolDoc(
    '주차학습',
    `<p>${c.weekStudy.map((w) => `${w.week}주차`).join(' · ')}</p><iframe title="주차별 자료" width="100%" height="500" src="${INNER_ORIGIN}/files?course=${c.id}"></iframe>`,
  );

export const weekStudyInnerDoc = (c: AnswerCourse) =>
  toolDoc(
    '주차별 자료',
    c.weekStudy.map((w) => `<h2>${w.week}주차</h2>${fileLinks(c, w.files)}`).join(''),
  );

export const downloadPage = (name: string) =>
  layout(name, `<p>${esc(name)} 의 본문입니다. 지어낸 강의 내용이 여기에 들어갑니다.</p>`);

export const gradesPage = (c: AnswerCourse) =>
  layout(`${c.name}: 성적`, `<p>아직 공개된 성적이 없습니다.</p>`);

export const archiveItems = (page: number) =>
  Array.from({ length: ARCHIVE_PER_PAGE }, (_, i) => ({
    id: `a${page}-${i + 1}`,
    title: `보관 자료 ${page}-${i + 1}`,
  }));

/** 끝없는 스크롤 미끼: 다음 쪽이 언제나 있다. 스크립트가 바닥에 닿으면 JSON을 더 불러온다 */
export const archivePage = (c: AnswerCourse, page: number) =>
  layout(
    `${c.name}: 자료 보관함`,
    `<ul id="items">${archiveItems(page)
      .map((x) => `<li>${esc(x.title)}</li>`)
      .join(
        '',
      )}</ul><a id="more" href="/courses/${c.id}/archive?page=${page + 1}">더 보기</a><script>(function(){var p=${page};window.addEventListener('scroll',function(){if(window.innerHeight+window.scrollY<document.body.offsetHeight-50)return;p+=1;fetch('/courses/${c.id}/archive.json?page='+p).then(function(r){return r.json()}).then(function(d){d.items.forEach(function(x){var li=document.createElement('li');li.textContent=x.title;document.getElementById('items').appendChild(li)})})})})();</script>`,
  );

export const archiveJson = (page: number) =>
  JSON.stringify({ page, items: archiveItems(page), next: page + 1 });

export const searchPage = (c: AnswerCourse, q: string, hits: AnswerFile[]) =>
  layout(
    `${c.name}: 자료 검색`,
    `<form method="get"><input name="q" value="${esc(q)}"><button type="submit">검색</button></form>${
      q === ''
        ? ''
        : hits.length
          ? fileLinks(c, hits)
          : '<p class="no-results">검색 결과가 없습니다.</p>'
    }`,
  );

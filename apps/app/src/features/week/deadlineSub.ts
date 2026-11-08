const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();
const EDGE = /^[\s·:：\-–—,/|]+|[\s·:：\-–—,/|]+$/g;

/** 할 일 문구에서 제목과 같은 부분을 뺀다. 남는 게 없으면 빈 문자열. */
export function todoWithoutTitle(todo: string, title: string): string {
  if (!norm(title)) return todo;
  if (norm(todo) === norm(title)) return '';
  const at = todo.toLowerCase().indexOf(title.trim().toLowerCase());
  if (at < 0) return todo;
  return (todo.slice(0, at) + ' ' + todo.slice(at + title.trim().length))
    .replace(EDGE, '')
    .replace(/\s+/g, ' ');
}

/** /week 카드 부제. 제목을 되풀이하지 않는다. */
export function deadlineSub(time: string, todo: string, title: string): string {
  return [time, todoWithoutTitle(todo, title)].filter(Boolean).join(' · ');
}

import type { LiveItem } from './liveModel';

// 대화 목록의 움직임에 필요한 순수 로직. 화면(ChatScreen)은 이 결과를 그대로 그리기만 한다.

/** 보낸 직후 목록에 먼저 올리는 말풍선. 서버 행이 오면 같은 키로 그 행이 된다 */
export interface Pending {
  id: string;
  text: string;
  /** 보낼 때 같은 말의 서버 행이 몇 개 있었는지. 이 번호부터가 이 말풍선의 행이다 */
  base: number;
}

const isMe = (i: LiveItem): i is Extract<LiveItem, { kind: 'me' | 'labre' }> => i.kind === 'me';
const countMine = (items: LiveItem[], text: string) =>
  items.filter((i) => isMe(i) && i.text === text).length;

export function newPending(
  server: LiveItem[],
  pendings: Pending[],
  text: string,
  seq: number,
): Pending {
  return { id: `pending-${seq}`, text, base: countMine(server, text) };
}

export function dropPending(pendings: Pending[], id: string): Pending[] {
  return pendings.filter((p) => p.id !== id);
}

/**
 * 서버 타임라인에 낙관적 말풍선을 합친다. 확정된 서버 행은 낙관적 행의 id를 물려받아 키가 안 바뀌고(다시 등장하지 않음),
 * 아직 안 온 말풍선은 맨 아래(입력 중 말풍선 앞)에 붙인다. 같은 말은 보낸 순서대로 새로 온 행에 맞춘다.
 */
export function applyPending(server: LiveItem[], pendings: Pending[]): LiveItem[] {
  if (pendings.length === 0) return server;
  const typing = server.at(-1)?.kind === 'typing' ? server.at(-1)! : null;
  const body = typing ? server.slice(0, -1) : [...server];
  const rename = new Map<number, string>();
  const waiting: LiveItem[] = [];
  const lastIndex = new Map<string, number>();
  for (const p of pendings) {
    const from = Math.max(p.base, (lastIndex.get(p.text) ?? -1) + 1);
    let seen = 0;
    let at = -1;
    for (let i = 0; i < body.length; i++) {
      const it = body[i]!;
      if (isMe(it) && it.kind === 'me' && it.text === p.text) {
        if (seen === from) {
          at = i;
          break;
        }
        seen++;
      }
    }
    if (at >= 0) {
      rename.set(at, p.id);
      lastIndex.set(p.text, from);
    } else {
      waiting.push({ id: p.id, kind: 'me', text: p.text });
    }
  }
  const merged = body.map((it, i) => {
    const id = rename.get(i);
    // 아직 확정 안 된 말풍선이 있으면 이전 말풍선의 '읽음'은 새 말풍선 아래로 가야 하므로 숨긴다.
    if (it.kind === 'me' && waiting.length > 0 && it.read)
      return { ...it, id: id ?? it.id, read: false };
    return id === undefined ? it : { ...it, id };
  });
  return [...merged, ...waiting, ...(typing ? [typing] : [])];
}

/** 입력 중 말풍선의 키. 답이 자리를 물려받을 때마다 하나씩 올라가 다음 입력 중은 새 키를 쓴다 */
export function typingId(aliases: Record<string, string>): string {
  return `typing-${Object.keys(aliases).length}`;
}

/**
 * 입력 중 말풍선이 답으로 바뀔 때 레이아웃이 튀지 않게, 새로 온 첫 비학생 항목이 입력 중 말풍선의 키를 물려받는다.
 * 같은 자리의 같은 칸에서 내용만 바뀌므로 높이 변화가 애니메이션으로 이어진다. 한 번 정한 별칭은 유지한다.
 */
export function adoptTypingSlot(
  aliases: Record<string, string>,
  prevIds: string[],
  next: LiveItem[],
): Record<string, string> {
  const claimed = new Set(Object.values(aliases));
  const slot = prevIds.find((id) => id.startsWith('typing-') && !claimed.has(id));
  if (!slot || next.some((i) => i.kind === 'typing')) return aliases;
  const shown = new Set(prevIds);
  const first = next.find((i) => i.kind !== 'me' && !shown.has(aliases[i.id] ?? i.id));
  if (!first || aliases[first.id]) return aliases;
  return { ...aliases, [first.id]: slot };
}

export function applyAliases(items: LiveItem[], aliases: Record<string, string>): LiveItem[] {
  if (Object.keys(aliases).length === 0) return items;
  return items.map((i) => (aliases[i.id] ? { ...i, id: aliases[i.id]! } : i));
}

/** 새 항목 표시. 처음 읽어 온 목록은 기존 항목이고, 그 뒤에 생긴 항목만 잠시 새 항목이다 */
export interface FreshState {
  known: Set<string>;
  fresh: Map<string, number>;
  init?: boolean;
}

export const FRESH_MS = 1200;

export function nextFresh(
  state: FreshState,
  ids: string[],
  now: number,
  ready: boolean,
): FreshState {
  if (!ready) return state;
  if (!state.init) return { known: new Set(ids), fresh: new Map(), init: true };
  const added = ids.filter((id) => !state.known.has(id));
  if (added.length === 0) return state;
  const known = new Set(state.known);
  const fresh = new Map([...state.fresh].filter(([, at]) => now - at <= FRESH_MS));
  for (const id of added) {
    known.add(id);
    fresh.set(id, now);
  }
  return { known, fresh, init: true };
}

export function isFresh(state: FreshState, id: string, now: number): boolean {
  const at = state.fresh.get(id);
  return at !== undefined && now - at <= FRESH_MS;
}

function same(a: LiveItem, b: LiveItem): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

/** 내용이 같은 항목은 이전 객체를 다시 쓴다. 행 컴포넌트(memo)가 바뀐 행만 다시 그리게 한다 */
export function reuseItems(prev: LiveItem[], next: LiveItem[]): LiveItem[] {
  const byId = new Map(prev.map((i) => [i.id, i]));
  const out = next.map((n) => {
    const p = byId.get(n.id);
    return p && same(p, n) ? p : n;
  });
  return out.length === prev.length && out.every((o, i) => o === prev[i]) ? prev : out;
}

/**
 * 새 항목이 들어왔을 때 맨 아래로 내릴지. 맨 아래 근처(offset 0)면 새 행의 등장·이동 애니메이션이 같은 흐름을 만들므로
 * 따로 스크롤하지 않는다(이중 이동 방지). 보낸 직후에는 위로 올려 둔 상태여도 한 번 내린다.
 */
export function scrollPlan(a: {
  stick: boolean;
  nearBottom: boolean;
  offset: number;
  reduce: boolean;
}): { scroll: boolean; animated: boolean } {
  const scroll = a.stick ? a.offset > 0 : a.nearBottom && a.offset > 0;
  return { scroll, animated: scroll && !a.reduce };
}

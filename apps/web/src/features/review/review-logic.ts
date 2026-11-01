export type ReviewStatus = 'pending' | 'approved' | 'editedApproved' | 'discarded';
export type DecisionStatus = Exclude<ReviewStatus, 'pending'>;
export type ReviewAction = 'approve' | 'edit' | 'discard' | 'next' | 'prev';

export interface ReviewItem {
  id: string;
  confidence: number;
}

export interface ReviewState {
  order: string[]; // 확신도 낮은 순
  statuses: Record<string, ReviewStatus>;
  currentId: string | null;
  undoStack: { id: string; prevStatus: ReviewStatus }[];
}

export function initReview(items: ReviewItem[]): ReviewState {
  const order = [...items].sort((a, b) => a.confidence - b.confidence).map((i) => i.id);
  const statuses: Record<string, ReviewStatus> = {};
  for (const id of order) statuses[id] = 'pending';
  return { order, statuses, currentId: order[0] ?? null, undoStack: [] };
}

export function confidenceBand(c: number): 'low' | 'mid' | 'high' {
  if (c >= 0.85) return 'high';
  if (c >= 0.6) return 'mid';
  return 'low';
}

export function select(state: ReviewState, id: string): ReviewState {
  return state.order.includes(id) ? { ...state, currentId: id } : state;
}

export function move(state: ReviewState, dir: 1 | -1): ReviewState {
  if (state.currentId === null) return state;
  const next = state.order[state.order.indexOf(state.currentId) + dir];
  return next === undefined ? state : { ...state, currentId: next };
}

// 결정 뒤 현재 위치 다음의 미결정 항목으로 간다(끝이면 처음부터 찾는다). 없으면 그대로 둔다.
function nextPending(state: ReviewState, statuses: Record<string, ReviewStatus>): string | null {
  const n = state.order.length;
  const start = state.currentId === null ? -1 : state.order.indexOf(state.currentId);
  for (let k = 1; k <= n; k++) {
    const id = state.order[(start + k) % n];
    if (id !== undefined && statuses[id] === 'pending') return id;
  }
  return state.currentId;
}

export function decide(state: ReviewState, status: DecisionStatus): ReviewState {
  const id = state.currentId;
  if (id === null) return state;
  const statuses = { ...state.statuses, [id]: status };
  return {
    ...state,
    statuses,
    currentId: nextPending(state, statuses),
    undoStack: [...state.undoStack, { id, prevStatus: state.statuses[id] ?? 'pending' }],
  };
}

// 되돌리면 그 항목으로 돌아가 다시 결정할 수 있다.
export function undo(state: ReviewState): ReviewState {
  const last = state.undoStack[state.undoStack.length - 1];
  if (!last) return state;
  return {
    ...state,
    statuses: { ...state.statuses, [last.id]: last.prevStatus },
    currentId: last.id,
    undoStack: state.undoStack.slice(0, -1),
  };
}

export function reduceReview(state: ReviewState, action: ReviewAction): ReviewState {
  switch (action) {
    case 'approve':
      return decide(state, 'approved');
    case 'edit':
      return decide(state, 'editedApproved');
    case 'discard':
      return decide(state, 'discarded');
    case 'next':
      return move(state, 1);
    case 'prev':
      return move(state, -1);
  }
}

const KEY_ACTIONS: Record<string, ReviewAction> = {
  a: 'approve',
  e: 'edit',
  d: 'discard',
  j: 'next',
  k: 'prev',
};

export interface KeyInput {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  target?: { tagName?: string; isContentEditable?: boolean } | null;
}

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

// 입력 칸 안에서 친 키와 조합키는 단축키가 아니다.
export function keyToAction(e: KeyInput): ReviewAction | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  const tag = e.target?.tagName?.toUpperCase();
  if ((tag && EDITABLE_TAGS.has(tag)) || e.target?.isContentEditable) return null;
  return KEY_ACTIONS[e.key.toLowerCase()] ?? null;
}

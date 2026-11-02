import type { ApprovalScope as DbScope, ChatSnapshot } from '../../data/supabase/chatTypes';
import type { ApprovalScope } from './cards/taskCardModel';
import type { TaskStep } from './cards/taskCardModel';

export type { ChatSnapshot };

export type LiveItem =
  | { id: string; kind: 'me' | 'labre'; text: string }
  | { id: string; kind: 'task'; taskId: string; title: string; steps: TaskStep[] }
  | { id: string; kind: 'approval'; approvalId: string; what: string; where: string }
  | { id: string; kind: 'handoff'; reason: string }
  | { id: string; kind: 'result'; title: string };

export function toApprovalScope(s: ApprovalScope): DbScope {
  return s === 'period' ? 'until' : s;
}

/** id가 같으면 바꾸고 없으면 붙인다. Realtime 행을 목록에 합친다. */
export function mergeRow<T extends { id: string | number }>(rows: T[], row: T): T[] {
  return rows.some((r) => r.id === row.id)
    ? rows.map((r) => (r.id === row.id ? row : r))
    : [...rows, row];
}

const byTime = (a: { created_at: string }, b: { created_at: string }) =>
  a.created_at.localeCompare(b.created_at);

/** 실제 행을 대화 항목으로. 메시지가 먼저, 작업·승인 카드가 뒤에 온다. */
export function buildLive(s: ChatSnapshot): LiveItem[] {
  const items: LiveItem[] = [...s.messages]
    .sort(byTime)
    .flatMap((m): LiveItem[] =>
      m.body ? [{ id: m.id, kind: m.direction === 'inbound' ? 'me' : 'labre', text: m.body }] : [],
    );
  for (const t of [...s.tasks].sort(byTime)) {
    const title = t.goal ?? '작업';
    if (t.status === 'done')
      items.push({ id: `result-${t.id}`, kind: 'result', title: `${title}을 마쳤어요` });
    else if (t.status === 'failed')
      items.push({ id: `fail-${t.id}`, kind: 'labre', text: `${title}을 끝내지 못했어요.` });
    else if (t.status === 'cancelled')
      items.push({ id: `cancel-${t.id}`, kind: 'labre', text: `${title}을 멈췄어요.` });
    else {
      const rows = s.steps.filter((x) => x.task_id === t.id);
      items.push({
        id: `task-${t.id}`,
        kind: 'task',
        taskId: t.id,
        title,
        steps: rows.map((x, i) => ({
          label: x.action ?? '단계',
          state: i === rows.length - 1 ? 'active' : 'done',
        })),
      });
    }
  }
  for (const a of s.approvals) {
    if (a.status !== 'pending') continue;
    items.push(
      a.tier === 'human'
        ? { id: `approval-${a.id}`, kind: 'handoff', reason: a.summary ?? '직접 해 주세요' }
        : {
            id: `approval-${a.id}`,
            kind: 'approval',
            approvalId: a.id,
            what: a.summary ?? a.action,
            where: a.action,
          },
    );
  }
  return items;
}

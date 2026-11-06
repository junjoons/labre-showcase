import { AI_SUBMIT_ACTION } from '../../../../../packages/shared/src/policy';
import type { ApprovalScope as DbScope, ChatSnapshot } from '../../data/supabase/chatTypes';
import type { ApprovalScope } from './cards/taskCardModel';
import type { TaskStep } from './cards/taskCardModel';

export type { ChatSnapshot };

export type LiveItem =
  | { id: string; kind: 'me' | 'labre'; text: string }
  | { id: string; kind: 'task'; taskId: string; title: string; steps: TaskStep[] }
  | {
      id: string;
      kind: 'approval';
      approvalId: string;
      what: string;
      where: string;
      /** AI가 쓴 과제의 제출이라 AI 사용 허용과 표기 확인이 필요하다 */
      aiUse: boolean;
    }
  | { id: string; kind: 'handoff'; taskId: string | null; reason: string }
  | {
      id: string;
      kind: 'otp' | 'easy_auth';
      taskId: string | null;
      approvalId: string;
      reason: string;
    }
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

const RESULT_REF = 'result:';

/** 첨부 작업의 목표 글에 붙은 `[첨부 파일 ...]` 줄은 제목에서 뺀다 */
const titleOf = (goal: string | null) => goal?.split('\n[첨부 파일')[0]?.trim() || '작업';

/** 첨부와 함께 보낸 말은 body가 비고 card.text에 있다(수신 루프가 같은 말로 작업을 또 만들지 않게) */
function textOf(m: ChatSnapshot['messages'][number]): string | null {
  if (m.body) return m.body;
  const card = m.card as { text?: unknown } | null;
  return typeof card?.text === 'string' && card.text ? card.text : null;
}

/** 실제 행을 대화 항목으로. 메시지가 먼저, 작업·승인 카드가 뒤에 온다. 워커 방향은 in/out이다. */
export function buildLive(s: ChatSnapshot): LiveItem[] {
  const done = new Set(s.tasks.filter((t) => t.status === 'done').map((t) => t.id));
  const reported = new Set<string>();
  const items: LiveItem[] = [...s.messages].sort(byTime).flatMap((m): LiveItem[] => {
    const text = textOf(m);
    if (!text) return [];
    const taskId = m.card_ref?.startsWith(RESULT_REF) ? m.card_ref.slice(RESULT_REF.length) : null;
    if (taskId) reported.add(taskId);
    // 결과 카드는 끝난 작업의 보고 문장을 제목으로 쓴다. 실패·취소 보고는 문장으로 둔다.
    if (taskId && done.has(taskId)) return [{ id: m.id, kind: 'result', title: text }];
    return [{ id: m.id, kind: m.direction === 'in' ? 'me' : 'labre', text }];
  });
  for (const t of [...s.tasks].sort(byTime)) {
    const title = titleOf(t.goal);
    if (reported.has(t.id)) continue;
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
    const reason = a.summary ?? '직접 해 주세요';
    // 인증번호와 간편인증은 라이브 뷰 대신 채팅 카드로 받는다. 워커가 쓰는 action 값이다.
    const chatKind = a.action === 'otp' || a.action === 'easy_auth' ? a.action : null;
    items.push(
      a.tier === 'human' && chatKind
        ? { id: `approval-${a.id}`, kind: chatKind, taskId: a.task_id, approvalId: a.id, reason }
        : a.tier === 'human'
          ? { id: `approval-${a.id}`, kind: 'handoff', taskId: a.task_id, reason }
          : {
              id: `approval-${a.id}`,
              kind: 'approval',
              approvalId: a.id,
              what: a.summary ?? (a.action === AI_SUBMIT_ACTION ? '과제 제출' : a.action),
              where: a.action,
              aiUse: a.action === AI_SUBMIT_ACTION,
            },
    );
  }
  return items;
}

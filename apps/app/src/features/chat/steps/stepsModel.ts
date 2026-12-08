// D-542 '라브레가 한 일' 묶음 계산(순수, 화면 없음). 일 하나의 발걸음 행들 → 줄 목록·머리 줄 값.
// 줄에는 코드가 쓴 사실(표의 이름표 글·건수·상태·시간)만 둔다. 행의 문자열은 어느 것도 그대로 되돌리지 않는다.
// 시계를 입력으로 받지 않는다: buildStepsView는 같은 행이면 같은 값이고, 도는 시간 글만 stepsHeadText가 nowMs로 만든다.
import type { WorkGroup, WorkStepRow } from '../../../data/supabase/workSteps';
import {
  STEP_LABEL_KEYS,
  STEP_LABEL_TEXT,
  STEP_WAIT_ENDED,
  blockedIcon,
  stepLabelText,
  type StepIconName,
} from './stepLabels';
import {
  blockedTag,
  countText,
  durationText,
  failTag,
  finishedText,
  runningText,
  waitReasonText,
  waitedText,
} from './stepText';

export type StepsStatus = 'running' | 'waiting' | 'blocked' | 'done' | 'stopped';
export type StepTone = 'ds' | 'chg' | 'chk';

export interface StepLine {
  key: string;
  rowKind: 'tool' | 'state';
  icon: StepIconName | 'spinner';
  labelText: string;
  /** 줄 이름표 뒤 보조 글(기다림 사유 등). */
  subText?: string;
  /** 줄 오른쪽 글(건수·걸린 시간). */
  right?: string;
  /** 줄 오른쪽 딱지(실패·막힘). */
  tag?: { text: string; tone: StepTone };
  state: 'run' | 'ok' | 'fail' | 'pending' | 'wait' | 'hold';
  /** 머리 줄의 '한 일 N'에 세는 줄인가(승인 전 흐린 줄만 false). */
  counted: boolean;
  /** 닫힌 이름표 키(모르는 값은 'other'). */
  labelKey: string;
  a11y: string;
}

export interface StepsView {
  workRef: string;
  status: StepsStatus;
  tone: 'chg' | 'chk' | null;
  head: {
    iconKind: 'spinner' | 'pause' | 'check' | 'stopped';
    toolCount: number;
    startedAtMs: number;
    endedAtMs: number | null;
  };
  lines: StepLine[];
  defaultOpen: boolean;
  taskIds: string[];
  a11yHead: string;
}

/**
 * 끝남 종류(D-535 STEP_LABELS의 done.*) → 머리 상태 표. 추정: 정상 종료는 질문에 답했거나 일을 마쳤거나
 * 찾는 것이 없다고 알렸거나 학생에게 넘겼거나 조용히 끝난 경우, 취소·실패는 중간에 멈춘 것으로 본다.
 * 표에 없는 값(other·모르는 코드)은 'stopped'.
 */
const DONE_NORMAL: ReadonlySet<string> = new Set([
  'done.answered',
  'done.completed',
  'done.not_found',
  'done.handed_off',
  'done.silent',
]);

const KNOWN_KEYS: ReadonlySet<string> = new Set(STEP_LABEL_KEYS);

const WORD = {
  ok: '완료',
  run: '진행 중',
  pending: '승인 전',
} as const;

const ms = (at: string): number => {
  const t = Date.parse(at);
  return Number.isNaN(t) ? 0 : t;
};

const byTime = (a: WorkStepRow, b: WorkStepRow) =>
  ms(a.at) - ms(b.at) || a.step_no - b.step_no || a.id - b.id;

const labelKeyOf = (label: string | null): string =>
  label !== null && KNOWN_KEYS.has(label) ? label : 'other';

/** 범위 글(과목·제출 기록 등) 자리. 발걸음 표에 칸이 생기면 여기만 채운다. */
const toolSubText = (_call: WorkStepRow): string | undefined => undefined;

function a11yLine(parts: ReadonlyArray<string | undefined>): string {
  return parts.filter((p): p is string => typeof p === 'string' && p !== '').join(', ');
}

interface ToolSlot {
  call: WorkStepRow;
  result: WorkStepRow | null;
  /** 이 줄이 있는 자리(정렬된 행 목록 안 위치). */
  at: number;
}

export function buildStepsView(group: WorkGroup): StepsView {
  const rows = [...group.steps].sort(byTime);
  const last = rows[rows.length - 1];

  // 도구 짝 맞추기: 같은 turn_id·같은 label의 아직 짝 없는 가장 앞 tool_call.
  const slots = new Map<number, ToolSlot>();
  const open: ToolSlot[] = [];
  rows.forEach((r, i) => {
    if (r.kind === 'tool_call') {
      const slot: ToolSlot = { call: r, result: null, at: i };
      slots.set(i, slot);
      open.push(slot);
    } else if (r.kind === 'tool_result') {
      const hit = open.find(
        (s) => s.result === null && s.call.turn_id === r.turn_id && s.call.label === r.label,
      );
      if (hit) hit.result = r;
    }
  });

  const status = statusOf(last);
  const isDone = last?.kind === 'done';

  // 승인 전 흐린 줄: 마지막 행이 승인 대기 막힘이고 바로 앞 행이 짝 없는 tool_call.
  let pendingAt = -1;
  if (last?.kind === 'blocked' && last.state === 'waiting_approval') {
    const prev = slots.get(rows.length - 2);
    if (prev && prev.result === null) pendingAt = prev.at;
  }

  const lines: StepLine[] = [];
  let toolCount = 0;
  rows.forEach((r, i) => {
    if (r.kind === 'tool_call') {
      const slot = slots.get(i)!;
      const pending = i === pendingAt;
      if (!pending) toolCount += 1;
      lines.push(toolLine(slot, pending, isDone));
    } else if (r.kind === 'wait') {
      lines.push(waitLine(r, rows[i + 1]));
    } else if (r.kind === 'arrival') {
      lines.push(arrivalLine(r));
    } else if (r.kind === 'blocked') {
      lines.push(blockedLine(r));
    }
  });

  const startedAtMs = rows.length > 0 ? ms(rows[0]!.at) : 0;
  const endedAtMs = isDone && last ? ms(last.at) : null;

  const tone =
    last?.kind === 'blocked'
      ? blockedTag(last.label, last.state).tone === 'chk'
        ? 'chk'
        : 'chg'
      : null;

  const taskIds: string[] = [];
  for (let i = rows.length - 1; i >= 0; i--) {
    const t = rows[i]!.task_id;
    if (t !== null && !taskIds.includes(t)) taskIds.push(t);
  }

  return {
    workRef: group.workRef,
    status,
    tone,
    head: {
      iconKind:
        status === 'done'
          ? 'check'
          : status === 'stopped'
            ? 'stopped'
            : status === 'blocked'
              ? 'pause'
              : 'spinner',
      toolCount,
      startedAtMs,
      endedAtMs,
    },
    lines,
    defaultOpen: status !== 'done' && status !== 'stopped',
    taskIds,
    a11yHead: `라브레가 한 일 ${toolCount}건, ${STATUS_WORD[status]}`,
  };
}

const STATUS_WORD: Readonly<Record<StepsStatus, string>> = {
  running: '진행 중',
  waiting: '기다리는 중',
  blocked: '멈춤',
  done: '끝남',
  stopped: '중간에 멈춤',
};

function statusOf(last: WorkStepRow | undefined): StepsStatus {
  if (!last) return 'running';
  if (last.kind === 'done') {
    return last.label !== null && DONE_NORMAL.has(last.label) ? 'done' : 'stopped';
  }
  if (last.kind === 'blocked') return 'blocked';
  if (last.kind === 'wait') return 'waiting';
  return 'running';
}

function toolLine(slot: ToolSlot, pending: boolean, groupDone: boolean): StepLine {
  const { call, result } = slot;
  // 도구 줄에 도구 이름표가 아닌 키(기다림·막힘 등)가 오면 '다른 작업'.
  const found = stepLabelText(call.label);
  const known = found.tone === 'tool';
  const t = known ? found : stepLabelText(null);
  const sub = toolSubText(call);
  const base = {
    key: `tool-${call.id}`,
    rowKind: 'tool' as const,
    labelText: t.text,
    ...(sub ? { subText: sub } : {}),
    labelKey: known ? labelKeyOf(call.label) : 'other',
  };
  const line = (
    over: Pick<StepLine, 'icon' | 'state' | 'counted'> & Partial<StepLine>,
    word: string,
  ): StepLine => {
    const { right, tag } = over;
    return {
      ...base,
      ...over,
      a11y: a11yLine([t.text, right, tag ? tag.text : word]),
    };
  };

  if (pending) return line({ icon: t.icon, state: 'pending', counted: false }, WORD.pending);
  if (result === null) {
    return groupDone
      ? line({ icon: t.icon, state: 'ok', counted: true }, WORD.ok)
      : line({ icon: 'spinner', state: 'run', counted: true }, WORD.run);
  }
  if (result.state === 'refused' || result.state === 'error') {
    return line(
      { icon: 'circle-x', state: 'fail', counted: true, tag: failTag(call.label, result.state) },
      WORD.ok,
    );
  }
  const right = result.state === 'empty' ? '결과 없음' : countText(result.item_count, null);
  return line(
    { icon: t.icon, state: 'ok', counted: true, ...(right !== '' ? { right } : {}) },
    WORD.ok,
  );
}

function waitLine(r: WorkStepRow, next: WorkStepRow | undefined): StepLine {
  const key = `wait-${r.id}`;
  const labelKey = labelKeyOf(r.label);
  if (!next) {
    const sub = waitReasonText(r.label, false) ?? undefined;
    const text = STEP_LABEL_TEXT['wait.task'].text;
    return {
      key,
      rowKind: 'state',
      icon: STEP_LABEL_TEXT['wait.task'].icon,
      labelText: text,
      ...(sub ? { subText: sub } : {}),
      state: 'wait',
      counted: false,
      labelKey,
      a11y: a11yLine([text, sub]),
    };
  }
  const sub = waitReasonText(r.label, true) ?? undefined;
  const right = waitedText(Math.round((ms(next.at) - ms(r.at)) / 1000));
  return {
    key,
    rowKind: 'state',
    icon: STEP_WAIT_ENDED.icon,
    labelText: STEP_WAIT_ENDED.text,
    ...(sub ? { subText: sub } : {}),
    right,
    state: 'ok',
    counted: false,
    labelKey,
    a11y: a11yLine([STEP_WAIT_ENDED.text, sub, right]),
  };
}

function arrivalLine(r: WorkStepRow): StepLine {
  const text = STEP_LABEL_TEXT['arrival.wake'];
  const count = countText(r.item_count, null);
  return {
    key: `arrival-${r.id}`,
    rowKind: 'state',
    icon: text.icon,
    labelText: text.text,
    ...(count !== '' ? { right: count } : {}),
    state: 'ok',
    counted: false,
    labelKey: labelKeyOf(r.label),
    a11y: a11yLine([text.text, count]),
  };
}

function blockedLine(r: WorkStepRow): StepLine {
  const text = STEP_LABEL_TEXT['blocked.permission'];
  const tag = blockedTag(r.label, r.state);
  return {
    key: `blocked-${r.id}`,
    rowKind: 'state',
    icon: blockedIcon(r.state),
    labelText: text.text,
    tag,
    state: 'hold',
    counted: false,
    labelKey: labelKeyOf(r.label),
    a11y: a11yLine([text.text, tag.text]),
  };
}

/** 머리 글. 진행·기다림일 때만 nowMs를 쓴다(서버·기기 시각 차이로 음수가 되면 0). */
export function stepsHeadText(view: StepsView, nowMs: number): string {
  const { toolCount, startedAtMs, endedAtMs } = view.head;
  const lead = toolCount > 0 ? `한 일 ${toolCount} · ` : '';
  const spanSec = (end: number) => Math.round(Math.max(0, end - startedAtMs) / 1000);
  switch (view.status) {
    case 'running':
    case 'waiting':
      return lead + runningText(Math.max(0, Math.floor((nowMs - startedAtMs) / 1000)) || 0);
    case 'blocked':
      return `${lead}멈춤`;
    case 'done':
      return lead + finishedText(spanSec(endedAtMs ?? startedAtMs));
    case 'stopped':
      return `${lead}${durationText(spanSec(endedAtMs ?? startedAtMs))} 만에 멈춤`;
  }
}

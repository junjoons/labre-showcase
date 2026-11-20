import {
  AI_SUBMIT_ACTION,
  NAVIGATE_EXTERNAL_ACTION,
  alwaysAskKind,
  grantKind,
} from '../../../../../packages/shared/src/policy';

/**
 * 승인 카드와 '카드 없이 한 일'을 앱에 보이는 말로(D-243, 결정 10).
 * 재료는 워커가 코드로 만든 approvals.evidence(services/worker/src/agent/approval.ts의 fieldsOf)와 결과 카드의
 * card.order_done이다. 모델이 쓴 글이나 내부 도구 이름(left_click 등)은 카드 줄로 내보내지 않는다.
 * 페이지에서 온 글자(버튼 이름·값)는 화면이 Markdown 없이 글자 그대로 그린다(규칙 6).
 */

export interface ApprovalValue {
  label: string;
  value: string;
}

export interface ApprovalView {
  what: string;
  /** 사이트 호스트. 모르면 빈 글(줄을 그리지 않는다) */
  where: string;
  values: ApprovalValue[];
  /** 왜 묻는지 한 줄. 워커가 남긴 자료로 알 수 없으면 null(줄을 숨긴다) */
  reason: string | null;
  aiUse: boolean;
}

/** 행동 종류 → 쉬운 말. 표에 없는 종류는 '웹에서 진행할 일' */
const KIND_SAY: Record<string, string> = {
  submit: '제출',
  assignment_submit: '과제 제출',
  apply: '신청',
  send_message: '메시지 보내기',
  send_mail: '메일 보내기',
  pay: '결제',
  delete: '삭제',
  create_account: '계정 만들기',
  change_settings: '설정 바꾸기',
  upload_file: '파일 올리기',
  credential_ask: '로그인 정보 넣기',
  save_skill: '스킬 저장',
  academic_irreversible: '되돌릴 수 없는 학사 처리',
};

/** 항상 묻는 일(ALWAYS_ASK_KINDS)의 사유 주어. 받침에 맞는 조사까지 */
const ALWAYS_SAY: Record<string, string> = {
  pay: '결제는',
  delete: '삭제는',
  create_account: '계정 만들기는',
  credential_ask: '로그인 정보를 넣는 일은',
  save_skill: '스킬 저장은',
  academic_irreversible: '되돌릴 수 없는 학사 처리는',
};

const FALLBACK = '웹에서 진행할 일';
const MAX_VALUE = 40;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** 제어·방향 문자와 줄바꿈을 지우고 길면 줄인다 */
export function shortValue(text: string): string {
  const plain = text
    .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > MAX_VALUE ? `${plain.slice(0, MAX_VALUE)}…` : plain;
}

/**
 * loadChat은 json 경로 선택으로 evidence의 조각만 같은 이름의 열로 읽고(fields·kinds·changed·ai_submission·order),
 * Realtime은 evidence 객체가 통째로 온다. 둘 다 같은 모양으로 읽는다
 */
function evidenceOf(row: object): Record<string, unknown> {
  const r = row as Record<string, unknown>;
  return isObject(r.evidence) ? r.evidence : r;
}

interface Field {
  key: string;
  label: string;
  value: string;
}

function fieldsOf(ev: Record<string, unknown>): Field[] {
  if (!Array.isArray(ev.fields)) return [];
  return ev.fields.flatMap((f) =>
    isObject(f) &&
    typeof f.key === 'string' &&
    typeof f.label === 'string' &&
    typeof f.value === 'string'
      ? [{ key: f.key, label: f.label, value: f.value }]
      : [],
  );
}

function hostOf(url: string | undefined): string {
  if (!url) return '';
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === 'http:' || protocol === 'https:' ? hostname : '';
  } catch {
    return '';
  }
}

/** 승인 행 하나 → 카드 줄. evidence가 없거나 옛 모양이어도 던지지 않는다 */
export function approvalView(row: { action: string; summary: string | null }): ApprovalView {
  const ev = evidenceOf(row);
  const fields = fieldsOf(ev);
  const get = (key: string) => fields.find((f) => f.key === key)?.value;
  const target = get('target');
  const destination = get('destination');
  const kinds = Array.isArray(ev.kinds)
    ? ev.kinds.filter((k): k is string => typeof k === 'string')
    : [];
  const aiUse = row.action === AI_SUBMIT_ACTION || ev.ai_submission === true;
  const external = row.action === NAVIGATE_EXTERNAL_ACTION;

  // 정책과 같은 표로 행동 종류를 정한다. 항상 묻는 종류가 섞였으면 그쪽이 먼저다
  const actions = kinds.map((kind) => ({ kind, label: target, url: destination }));
  const always = actions.map((a) => alwaysAskKind(a)).find((k) => k !== null) ?? null;
  const kind = always ?? actions.map((a) => grantKind(a)).find((k) => k in KIND_SAY) ?? null;

  const say = aiUse ? '과제 제출' : external ? '다른 사이트로 이동' : kind ? KIND_SAY[kind]! : null;
  const shownTarget = target && !external ? shortValue(target) : '';
  const lead = say ?? (row.summary ? shortValue(row.summary) : FALLBACK);
  const what = shownTarget && (say || !row.summary) ? `${lead} · "${shownTarget}"` : lead;

  const changed = Array.isArray(ev.changed) ? ev.changed : null;
  const values = fields
    .filter((f) => f.key.startsWith('value:') && (!changed || changed.includes(f.key)))
    .map((f) => ({ label: shortValue(f.label), value: shortValue(f.value) }));

  const reason = aiUse
    ? 'AI가 쓴 글을 내는 일은 시키셔도 항상 여쭤봐요'
    : always && ALWAYS_SAY[always]
      ? `${ALWAYS_SAY[always]} 시키셔도 항상 여쭤봐요`
      : external
        ? '값이 붙은 주소로 다른 사이트에 가는 일이라 여쭤봐요'
        : changed
          ? '승인하신 뒤 바뀐 부분만 다시 여쭤봐요'
          : null;

  return {
    what,
    where: shortValue(get('site') ?? hostOf(destination)),
    values,
    reason,
    aiUse,
  };
}

/** 워커 finishTask가 결과 글 끝에 붙이는 머리 줄(packages/shared/src/templates/task.ts orderDoneText) */
const ORDER_HEAD = '시키신 대로 승인 카드 없이 한 일:';

export interface OrderDoneLine {
  text: string;
  ok: boolean;
}

/**
 * 결과 글에서 코드가 붙인 '한 일 목록'을 보고문과 떼어 낸다. card.order_done의 수(N)만큼 끝에서 센다:
 * 끝 N줄이 '- '로 시작하고 그 앞 줄이 머리 줄일 때만이다. 목록은 보고문 뒤에 코드가 붙이므로 모델 글이 흉내 내도
 * 끝 자리를 차지하지 못한다. 맞지 않으면 null이고 결과 카드는 지금처럼 글 전체를 보인다.
 */
export function orderDoneOf(
  body: string,
  card: unknown,
): { report: string; lines: OrderDoneLine[] } | null {
  const facts = isObject(card) && Array.isArray(card.order_done) ? card.order_done : [];
  if (facts.length === 0) return null;
  const all = body.split('\n');
  const head = all.length - facts.length - 1;
  if (head < 0 || all[head] !== ORDER_HEAD) return null;
  const tail = all.slice(head + 1);
  if (!tail.every((l) => l.startsWith('- '))) return null;
  return {
    report: all.slice(0, head).join('\n').trim(),
    lines: tail.map((l, i) => ({
      text: l.slice(2),
      ok: isObject(facts[i]) && facts[i].ok === true,
    })),
  };
}

/** 지시 허가 묶음 → 쉬운 말(packages/shared/src/templates/task.ts의 ORDER_WHAT_SAY와 같은 말) */
const FAMILY_SAY: Record<string, string> = {
  submit: '과제 제출',
  send: '보내기',
  apply: '신청',
  upload: '파일 올리기',
  settings: '설정 변경',
};

/** 지시 허가로 카드 없이 실행한 기록(approvals basis order) → 작업 진행 줄 */
export function orderStepLabel(row: object): string {
  const order = evidenceOf(row).order;
  const families = isObject(order) && Array.isArray(order.families) ? order.families : [];
  const last = families.at(-1);
  const say = typeof last === 'string' ? FAMILY_SAY[last] : undefined;
  const failed = isObject(order) && order.ok === false;
  return ['지시하신 대로 진행', ...(say ? [say] : []), ...(failed ? ['끝나지 않음'] : [])].join(
    ' · ',
  );
}

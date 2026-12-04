/**
 * 사실의 출처 표시(순수). 보안 경계가 아니라 구조 규칙이다.
 * 신뢰 순서: student_said = card_pick > code_computed > model_inferred > external
 */

export const ORIGINS = [
  'student_said', // 학생이 말함(근거 인용이 그 학생 메시지에 있음)
  'card_pick', // 학생이 카드·번호 목록에서 고름
  'code_computed', // 코드가 계산
  'external', // LMS·웹·강의 글에서 읽음
  'model_inferred', // 조용한 기억 리뷰의 추정
] as const;

export type Origin = (typeof ORIGINS)[number];

const RANK: Record<Origin, number> = {
  student_said: 3,
  card_pick: 3,
  code_computed: 2,
  model_inferred: 1,
  external: 0,
};

/** 클수록 믿을 만하다 */
export function trustRank(origin: Origin): number {
  return RANK[origin];
}

function isOrigin(raw: unknown): raw is Origin {
  return typeof raw === 'string' && (ORIGINS as readonly string[]).includes(raw);
}

/** 모르는 값·표시 없음은 external */
export function parseOrigin(raw: unknown): Origin {
  return isOrigin(raw) ? raw : 'external';
}

/** 섞이면 더 엄격한(낮은) 쪽. 빈 입력은 external. 같은 신뢰면 먼저 나온 쪽 */
export function mergeOrigins(inputs: readonly Origin[]): Origin {
  let result: Origin | undefined;
  for (const raw of inputs) {
    const origin = parseOrigin(raw);
    if (result === undefined || RANK[origin] < RANK[result]) result = origin;
  }
  return result ?? 'external';
}

/**
 * 코드가 계산한 값의 출처. 입력이 있으면 입력 출처를 섞은 것보다 높을 수 없다
 * (코드가 계산했다는 표시로 외부 글을 세탁하지 못함). 입력이 없으면 code_computed.
 */
export function computedOrigin(inputs: readonly Origin[]): Origin {
  if (inputs.length === 0) return 'code_computed';
  return mergeOrigins(inputs);
}

/** 모델·외부가 준 표시는 현재 신뢰보다 높으면 무시한다(낮추기만, 올리기 불가) */
export function lowerOnly(current: Origin, claimed: unknown): Origin {
  const next = parseOrigin(claimed);
  return RANK[next] < RANK[current] ? next : current;
}

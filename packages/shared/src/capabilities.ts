import type { ActionKind, ActionTier } from './policy';

/**
 * Labre 능력 상태.
 * - can: 학생 확인 없이 바로 할 수 있는 일(policy.ts auto 및 제품 기능)
 * - can_with_approval: 승인 카드를 확인한 뒤 대신 할 수 있는 일(policy.ts approve)
 * - human_step: 학생이 직접 해야 하는 단계(policy.ts human)
 * - cannot: 하지 않거나 아직 지원하지 않는 일(policy.ts deny 및 미지원 제품 기능)
 */
export type CapabilityStatus = 'can' | 'can_with_approval' | 'human_step' | 'cannot';

export interface Capability {
  readonly id: string;
  /** 학생이 알아볼 짧은 한국어 이름 */
  readonly label: string;
  readonly status: CapabilityStatus;
  /** policy.ts KIND_TIERS의 단일 행동 종류 */
  readonly kind?: ActionKind;
  /** 여러 auto 행동 종류를 하나로 묶어 덮을 때 */
  readonly kinds?: readonly ActionKind[];
  /** Labre가 학생에게 말할 때 쓸 한 줄 사실 */
  readonly say: string;
  /** 못 하는 일일 때 학생에게 제안할 대안 */
  readonly alternative?: string;
  /** formatCapabilitiesForPrompt 기본 요약(6~8줄)에 포함할지 여부 */
  readonly inPrompt?: boolean;
}

/** policy.ts ActionTier와 능력 상태의 고정 대응 */
export const TIER_TO_STATUS: Readonly<Record<ActionTier, CapabilityStatus>> = {
  auto: 'can',
  approve: 'can_with_approval',
  human: 'human_step',
  deny: 'cannot',
};

const CAPABILITY_LIST = [
  // ----- 제품 능력 (can) -----
  {
    id: 'reminders',
    label: '알림 만들기·바꾸기·끄기',
    status: 'can',
    say: '원하는 시각이나 마감에 맞춰 알림을 새로 만들거나 바꾸고 끌 수 있어요.',
    inPrompt: true,
  },
  {
    id: 'lms_sync',
    label: '학교 사이트(LMS) 읽기와 마감·출결 조회',
    status: 'can',
    kind: 'lms_sync',
    say: '학교 사이트와 LMS의 공지·과제·마감·출결을 바로 확인해 드릴 수 있어요.',
    inPrompt: true,
  },
  {
    id: 'lecture_notes',
    label: '수업 녹음 정리',
    status: 'can',
    say: '수업 녹음을 듣고 핵심 내용과 할 일을 정리해 드릴 수 있어요.',
    inPrompt: true,
  },

  // ----- 정책표 auto (can) -----
  {
    id: 'web_read',
    label: '웹 페이지 읽기와 검색',
    status: 'can',
    kinds: ['read_page', 'find', 'screenshot', 'scroll', 'search'],
    say: '웹 페이지와 학교 안내 글을 찾아 읽고 내용을 정리해 드릴 수 있어요.',
  },
  {
    id: 'web_navigate',
    label: '페이지 이동과 자료 내려받기',
    status: 'can',
    kinds: ['navigate', 'follow_link', 'download'],
    say: '필요한 페이지로 이동해 수업 자료나 첨부 파일을 내려받을 수 있어요.',
  },
  {
    id: 'credential_auto',
    label: '저장된 계정 자동 로그인',
    status: 'can',
    kind: 'credential_auto',
    say: '금고에 자동 사용으로 저장해 두신 계정으로 바로 로그인해 진행할 수 있어요.',
  },
  {
    id: 'draft_and_write',
    label: '양식·과제 초안 작성',
    status: 'can',
    kinds: ['form_draft', 'assignment_write'],
    say: '입력 양식이나 과제 초안을 미리 채우고 써 드릴 수 있어요.',
  },
  {
    id: 'reversible_actions',
    label: '설정 변경·파일 첨부·작업 방식 저장',
    status: 'can',
    kinds: ['change_settings', 'upload_file', 'save_skill'],
    say: '되돌릴 수 있는 설정 변경이나 이 작업의 파일 첨부는 바로 처리할 수 있어요.',
  },

  // ----- 정책표 approve (can_with_approval) -----
  {
    id: 'send_mail',
    label: '메일 보내기',
    status: 'can_with_approval',
    kind: 'send_mail',
    say: '승인 카드를 확인하신 뒤 제가 보내 드릴 수 있어요.',
    inPrompt: true,
  },
  {
    id: 'assignment_submit',
    label: '과제 제출',
    status: 'can_with_approval',
    kind: 'assignment_submit',
    say: '승인 카드를 확인하신 뒤 제가 대신 제출해 드릴 수 있어요.',
    inPrompt: true,
  },
  {
    id: 'submit',
    label: '양식·글 제출',
    status: 'can_with_approval',
    kind: 'submit',
    say: '승인 카드를 확인하신 뒤 제출해 드릴 수 있어요.',
  },
  {
    id: 'apply',
    label: '신청·예약',
    status: 'can_with_approval',
    kind: 'apply',
    say: '승인 카드를 확인하신 뒤 신청이나 예약을 진행해 드릴 수 있어요.',
  },
  {
    id: 'send_message',
    label: '메시지·쪽지 보내기',
    status: 'can_with_approval',
    kind: 'send_message',
    say: '승인 카드를 확인하신 뒤 메시지나 쪽지를 보내 드릴 수 있어요.',
  },
  {
    id: 'pay',
    label: '결제·구매',
    status: 'can_with_approval',
    kind: 'pay',
    say: '승인 카드를 직접 확인해 주셔야 결제나 구매를 진행할 수 있어요.',
  },
  {
    id: 'delete',
    label: '글·파일·계정 삭제',
    status: 'can_with_approval',
    kind: 'delete',
    say: '되돌릴 수 없는 삭제는 승인 카드를 확인하신 뒤 진행할 수 있어요.',
  },
  {
    id: 'create_account',
    label: '회원가입·계정 만들기',
    status: 'can_with_approval',
    kind: 'create_account',
    say: '새 계정 만들기는 승인 카드를 확인하신 뒤 진행할 수 있어요.',
  },
  {
    id: 'credential_ask',
    label: '매번 확인하는 로그인 입력',
    status: 'can_with_approval',
    kind: 'credential_ask',
    say: '매번 확인하도록 둔 계정은 승인 카드를 확인하신 뒤 입력할 수 있어요.',
  },
  {
    id: 'academic_irreversible',
    label: '휴학·자퇴·철회·환불 같은 학사 처리',
    status: 'can_with_approval',
    kind: 'academic_irreversible',
    say: '되돌릴 수 없는 학사 처리는 매번 승인 카드를 확인하신 뒤에만 진행해요.',
  },

  // ----- 정책표 human (human_step) -----
  {
    id: 'captcha',
    label: '자동입력방지(캡차) 풀기',
    status: 'human_step',
    kind: 'captcha',
    say: '자동입력방지 화면은 학생이 직접 풀어 주셔야 이어서 진행할 수 있어요.',
  },
  {
    id: 'otp',
    label: '인증번호·2차 인증',
    status: 'human_step',
    kind: 'otp',
    say: '인증번호나 2차 인증 단계는 학생이 직접 확인해 주셔야 해요.',
  },
  {
    id: 'easy_auth',
    label: '간편인증',
    status: 'human_step',
    kind: 'easy_auth',
    say: '간편인증은 학생이 직접 승인해 주셔야 이어서 진행할 수 있어요.',
  },
  {
    id: 'identity_verification',
    label: '본인인증',
    status: 'human_step',
    kind: 'identity_verification',
    say: '본인인증 단계는 학생이 직접 진행해 주셔야 해요.',
  },
  {
    id: 'password_change_required',
    label: '비밀번호 변경',
    status: 'human_step',
    kind: 'password_change_required',
    say: '비밀번호 변경은 학생이 직접 진행해 주셔야 해요.',
  },
  {
    id: 'security_bypass',
    label: '보안 프로그램 설치',
    status: 'human_step',
    kind: 'security_bypass',
    say: '보안 프로그램 설치가 필요한 단계는 학생이 직접 해 주셔야 해요.',
  },
  {
    id: 'credential_retry',
    label: '틀린 비밀번호 다시 입력',
    status: 'human_step',
    kind: 'credential_retry',
    say: '계정 잠금을 막기 위해 비밀번호가 틀리면 학생이 직접 다시 입력해 주셔야 해요.',
  },
  {
    id: 'certificate_storage',
    label: '공동·금융인증서 선택과 비밀번호 입력',
    status: 'human_step',
    kind: 'certificate_storage',
    say: '인증서 파일과 비밀번호는 보관하지 않아 학생이 직접 선택해 주셔야 해요.',
  },

  // ----- 정책표 deny 및 미지원 제품 기능 (cannot) -----
  {
    id: 'external_calendar',
    label: '외부 캘린더에 등록',
    status: 'cannot',
    say: '외부 캘린더에는 직접 등록하지 못해요. 알림으로 대신 알려 드릴 수 있어요.',
    alternative: '알림으로 대신 알려 드릴 수 있어요',
    inPrompt: true,
  },
  {
    id: 'scheduled_school_site_automation',
    label: '정해진 때마다 학교 사이트를 자동으로 조작하기',
    status: 'cannot',
    say: '정해진 시각마다 학교 사이트를 자동으로 조작하지는 못해요. 원하실 때 조회하거나 알림으로 알려 드릴 수 있어요.',
    alternative: '원하실 때 조회하거나 알림으로 알려 드릴 수 있어요',
    inPrompt: true,
  },
  {
    id: 'course_registration_click',
    label: '수강신청 클릭 대행',
    status: 'cannot',
    kind: 'course_registration_click',
    say: '수강신청의 신청·변경·취소 클릭은 대신하지 않아요. 직접 진행해 주세요.',
    inPrompt: true,
  },
  {
    id: 'other_student_account',
    label: '다른 사람 계정 사용',
    status: 'cannot',
    kind: 'other_student_account',
    say: '다른 사람의 계정으로는 로그인하거나 대신 작업하지 않아요.',
  },
  {
    id: 'quiz_attempt',
    label: '퀴즈 대신 응시',
    status: 'cannot',
    kind: 'quiz_attempt',
    say: '퀴즈는 대신 풀거나 응시하지 않아요.',
  },
  {
    id: 'exam_attempt',
    label: '시험 대신 응시',
    status: 'cannot',
    kind: 'exam_attempt',
    say: '시험은 대신 응시하지 않아요.',
  },
  {
    id: 'video_attendance_autoplay',
    label: '출석 영상 자동 재생',
    status: 'cannot',
    kind: 'video_attendance_autoplay',
    say: '영상을 자동으로 재생해 출석을 채우는 일은 하지 않아요.',
  },
] as const satisfies readonly Capability[];

type EntryKinds<E> =
  | (E extends { readonly kind: infer K extends ActionKind } ? K : never)
  | (E extends { readonly kinds: readonly (infer K extends ActionKind)[] } ? K : never);
type CoveredActionKind = EntryKinds<(typeof CAPABILITY_LIST)[number]>;
type AssertNever<T extends never> = T;
/** policy.ts에 새 ActionKind가 추가되면 여기서 컴파일 오류가 난다 */
type _AllPolicyKindsCovered = AssertNever<Exclude<ActionKind, CoveredActionKind>>;

/** Labre 능력 사실표 단일 원천(프롬프트·평가 공용) */
export const CAPABILITIES: readonly Capability[] = CAPABILITY_LIST;

/** 항목 하나가 덮는 policy.ts ActionKind 목록 */
export function capabilityKinds(cap: Capability): readonly ActionKind[] {
  const out: ActionKind[] = [];
  if (cap.kind !== undefined) out.push(cap.kind);
  if (cap.kinds !== undefined) out.push(...cap.kinds);
  return out;
}

export interface FormatCapabilitiesOptions {
  readonly enabled?: readonly string[];
}

/**
 * 프롬프트에 넣을 짧은 능력 사실 요약(6~8줄 이내, 결정적).
 * 각 줄은 '- {label}: {say}' 형식이며 정책표·도구 이름·내부 코드는 출력하지 않는다.
 */
export function formatCapabilitiesForPrompt(opts?: FormatCapabilitiesOptions): string {
  const enabled = opts?.enabled ? new Set(opts.enabled) : null;
  const items = CAPABILITIES.filter((cap) => {
    if (!cap.inPrompt) return false;
    if (!enabled) return true;
    if (enabled.has(cap.id)) return true;
    if (cap.kind !== undefined && enabled.has(cap.kind)) return true;
    if (cap.kinds !== undefined && cap.kinds.some((k) => enabled.has(k))) return true;
    return false;
  });
  return items.map((cap) => `- ${cap.label}: ${cap.say}`).join('\n');
}

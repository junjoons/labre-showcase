import { describe, expect, it } from 'vitest';
import {
  CAPABILITIES,
  TIER_TO_STATUS,
  capabilityKinds,
  formatCapabilitiesForPrompt,
  type Capability,
  type CapabilityStatus,
} from './capabilities';
import {
  classifyAction,
  type ActionKind,
  type ActionTier,
  type PolicyAction,
  type PolicyContext,
} from './policy';

/**
 * policy.ts KIND_TIERS의 전체 키와 기대 등급.
 * Record<ActionKind, ActionTier>로 고정하므로 정책에 새 ActionKind가 생기면
 * 타입 검사가 즉시 실패하고(표가 썩지 않음), 아래 classifyAction 대조가 등급 어긋남을 잡는다.
 */
const POLICY_KIND_TIERS: Readonly<Record<ActionKind, ActionTier>> = {
  // auto (15)
  read_page: 'auto',
  find: 'auto',
  screenshot: 'auto',
  scroll: 'auto',
  search: 'auto',
  navigate: 'auto',
  follow_link: 'auto',
  download: 'auto',
  credential_auto: 'auto',
  lms_sync: 'auto',
  form_draft: 'auto',
  assignment_write: 'auto',
  change_settings: 'auto',
  upload_file: 'auto',
  save_skill: 'auto',
  // approve (10)
  submit: 'approve',
  assignment_submit: 'approve',
  apply: 'approve',
  send_message: 'approve',
  send_mail: 'approve',
  pay: 'approve',
  delete: 'approve',
  create_account: 'approve',
  credential_ask: 'approve',
  academic_irreversible: 'approve',
  // human (8)
  captcha: 'human',
  otp: 'human',
  easy_auth: 'human',
  identity_verification: 'human',
  password_change_required: 'human',
  security_bypass: 'human',
  credential_retry: 'human',
  certificate_storage: 'human',
  // deny (5)
  other_student_account: 'deny',
  quiz_attempt: 'deny',
  exam_attempt: 'deny',
  video_attendance_autoplay: 'deny',
  course_registration_click: 'deny',
};

const LMS_URL = 'https://learning.hanyang.ac.kr/courses/1';
const BASE_CTX: PolicyContext = {
  requestHosts: ['hanyang.ac.kr'],
  taskFiles: ['report.pdf'],
  now: new Date('2026-12-04T03:00:00Z'),
};

function policyTierOf(kind: ActionKind): ActionTier {
  const action: PolicyAction =
    kind === 'upload_file' ? { kind, url: LMS_URL, file: 'report.pdf' } : { kind, url: LMS_URL };
  return classifyAction(action, BASE_CTX).tier;
}

function indexByKind(list: readonly Capability[]): Map<ActionKind, Capability> {
  const map = new Map<ActionKind, Capability>();
  for (const cap of list) {
    for (const kind of capabilityKinds(cap)) {
      if (map.has(kind)) {
        throw new Error(`중복된 ActionKind: ${kind}`);
      }
      map.set(kind, cap);
    }
  }
  return map;
}

describe('CAPABILITIES와 policy.ts KIND_TIERS 정합성', () => {
  const allKinds = Object.keys(POLICY_KIND_TIERS) as ActionKind[];
  const byKind = indexByKind(CAPABILITIES);

  it('모든 항목의 id는 중복이 없고 label·say가 비어 있지 않다', () => {
    const ids = new Set<string>();
    for (const cap of CAPABILITIES) {
      expect(cap.id.trim().length).toBeGreaterThan(0);
      expect(ids.has(cap.id)).toBe(false);
      ids.add(cap.id);
      expect(cap.label.trim().length).toBeGreaterThan(0);
      expect(cap.say.trim().length).toBeGreaterThan(0);
    }
  });

  it('POLICY_KIND_TIERS가 policy.ts classifyAction 실제 등급과 모두 일치한다', () => {
    for (const kind of allKinds) {
      expect(policyTierOf(kind), `${kind}의 실제 정책 등급`).toBe(POLICY_KIND_TIERS[kind]);
    }
  });

  it('policy.ts의 모든 approve·human·deny 키가 표에 단독 항목으로 있고 status가 등급과 일치한다', () => {
    const expectedMap: Record<'approve' | 'human' | 'deny', CapabilityStatus> = {
      approve: 'can_with_approval',
      human: 'human_step',
      deny: 'cannot',
    };

    for (const kind of allKinds) {
      const tier = POLICY_KIND_TIERS[kind];
      if (tier === 'auto') continue;
      const cap = byKind.get(kind);
      expect(cap, `${kind}(${tier})이 CAPABILITIES에 있어야 한다`).toBeDefined();
      expect(cap?.kind).toBe(kind);
      expect(cap?.status).toBe(expectedMap[tier]);
    }
  });

  it('policy.ts의 모든 auto 키도 빠짐없이 can으로 덮여 있고 총 덮는 키 수가 KIND_TIERS 키 수와 같다', () => {
    for (const kind of allKinds) {
      if (POLICY_KIND_TIERS[kind] !== 'auto') continue;
      const cap = byKind.get(kind);
      expect(cap, `${kind}(auto)이 CAPABILITIES에 있어야 한다`).toBeDefined();
      expect(cap?.status).toBe(TIER_TO_STATUS.auto);
    }
    expect(byKind.size).toBe(allKinds.length);
  });
});

describe('핵심 제품 능력 사실', () => {
  it('send_mail 항목은 can_with_approval이고 승인 카드 뒤 보낼 수 있다는 사실을 담는다', () => {
    const mail = CAPABILITIES.find((c) => c.kind === 'send_mail');
    expect(mail).toBeDefined();
    expect(mail?.status).toBe('can_with_approval');
    expect(mail?.say).toContain('승인 카드');
    expect(mail?.say).toContain('보내 드릴 수 있어요');
  });

  it('외부 캘린더 등록과 수강신청 클릭은 cannot이고 캘린더에는 대안이 있다', () => {
    const calendar = CAPABILITIES.find((c) => c.id === 'external_calendar');
    expect(calendar).toBeDefined();
    expect(calendar?.status).toBe('cannot');
    expect(calendar?.alternative).toBe('알림으로 대신 알려 드릴 수 있어요');

    const sugang = CAPABILITIES.find((c) => c.kind === 'course_registration_click');
    expect(sugang).toBeDefined();
    expect(sugang?.status).toBe('cannot');
  });

  it('정책표 밖 제품 능력(알림·LMS 조회·수업 녹음 정리·정기 자동 조작)이 빠짐없이 들어 있다', () => {
    const byId = new Map(CAPABILITIES.map((c) => [c.id, c]));
    expect(byId.get('reminders')?.status).toBe('can');
    expect(byId.get('lms_sync')?.status).toBe('can');
    expect(byId.get('lecture_notes')?.status).toBe('can');
    expect(byId.get('scheduled_school_site_automation')?.status).toBe('cannot');
  });
});

describe('formatCapabilitiesForPrompt', () => {
  it('기본 요약은 6~8줄의 "- {label}: {say}" 형식이고 내부 이름이 없다', () => {
    const text = formatCapabilitiesForPrompt();
    const lines = text.split('\n');
    expect(lines.length).toBeGreaterThanOrEqual(6);
    expect(lines.length).toBeLessThanOrEqual(8);

    for (const line of lines) {
      expect(line.startsWith('- ')).toBe(true);
      expect(line).toContain(': ');
    }

    const forbidden = [
      'send_mail',
      'KIND_TIERS',
      'can_with_approval',
      'human_step',
      'course_registration_click',
      'lms_sync',
      'assignment_submit',
      'schedule_routine',
      'task_create',
    ];
    for (const token of forbidden) {
      expect(text).not.toContain(token);
    }
    expect(text).toContain('승인 카드');
  });

  it('같은 입력이면 항상 같은 글을 돌려준다(결정적)', () => {
    expect(formatCapabilitiesForPrompt()).toBe(formatCapabilitiesForPrompt());
    expect(formatCapabilitiesForPrompt({ enabled: ['send_mail', 'reminders'] })).toBe(
      formatCapabilitiesForPrompt({ enabled: ['reminders', 'send_mail'] }),
    );
  });

  it('enabled 옵션으로 지정한 능력만 걸러낸다', () => {
    const text = formatCapabilitiesForPrompt({ enabled: ['reminders', 'send_mail'] });
    const lines = text.split('\n');
    expect(lines.length).toBe(2);
    expect(lines[0]).toContain('알림');
    expect(lines[1]).toContain('메일 보내기');
    expect(formatCapabilitiesForPrompt({ enabled: [] })).toBe('');
  });
});

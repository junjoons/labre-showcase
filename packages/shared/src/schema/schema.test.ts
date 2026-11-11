import { describe, expect, test } from 'vitest';
import {
  approvalSchema,
  classificationSchema,
  lmsItemTypeSchema,
  permissionSchema,
  profileSchema,
  siteBlockSignalSchema,
  sourceSchema,
  taskSchema,
  userItemSchema,
} from './index';

const uid = '11111111-1111-4111-8111-111111111111';
const now = '2026-03-02T08:30:00+09:00';

describe('enum', () => {
  test('분류와 소스가 SCREENS 표기와 같다', () => {
    expect(classificationSchema.options).toEqual(['P1', '변경', 'P2', 'P3', '보내지 않음']);
    expect(sourceSchema.options).toEqual(['LMS', '학사', '학과', '공과대학', '학생회', '구두']);
  });
});

describe('차단 신호', () => {
  test('site_blocks.signal 값이 마이그레이션 check와 같다', () => {
    expect(siteBlockSignalSchema.options).toEqual(['captcha', 'http_403', 'challenge']);
  });
});

describe('LMS 과제·토론 칸 (D-73)', () => {
  const item = {
    id: uid,
    user_id: uid,
    title: '[가상] 에세이',
    due_at: now,
    classification: 'P2',
    source: 'LMS',
    source_url: null,
    confidence: 1,
    status: '확정',
    created_at: now,
  };
  test('item_type 값이 020 마이그레이션 check와 같다', () => {
    expect(lmsItemTypeSchema.options).toEqual(['assignment', 'discussion']);
  });
  test('새 칸은 없어도 되고, 있으면 모양을 지킨다', () => {
    expect(userItemSchema.safeParse(item).success).toBe(true);
    const full = {
      ...item,
      item_type: 'discussion',
      opens_at: now,
      submitted: true,
      lms_url: 'https://learning.hanyang.ac.kr/courses/1/discussion_topics/2',
      duration_sec: null,
    };
    expect(userItemSchema.safeParse(full).success).toBe(true);
    expect(userItemSchema.safeParse({ ...full, item_type: 'quiz' }).success).toBe(false);
    expect(userItemSchema.safeParse({ ...full, duration_sec: -1 }).success).toBe(false);
    expect(userItemSchema.safeParse({ ...full, lms_url: 'javascript:x' }).success).toBe(false);
  });
});

describe('거부', () => {
  const item = {
    id: uid,
    user_id: uid,
    title: '수강정정',
    due_at: now,
    classification: 'P1',
    source: '학사',
    source_url: null,
    confidence: 0.9,
    status: '확정',
    created_at: now,
  };
  test('올바른 항목은 통과', () => {
    expect(userItemSchema.safeParse(item).success).toBe(true);
  });
  test('알 수 없는 분류, 소스, 범위 밖 확신도 거부', () => {
    expect(userItemSchema.safeParse({ ...item, classification: 'P4' }).success).toBe(false);
    expect(userItemSchema.safeParse({ ...item, source: '네이버' }).success).toBe(false);
    expect(userItemSchema.safeParse({ ...item, confidence: 1.2 }).success).toBe(false);
  });
  test('uuid가 아닌 id 거부', () => {
    expect(userItemSchema.safeParse({ ...item, id: 'x' }).success).toBe(false);
  });
  test('작업 상태와 승인 단계 거부', () => {
    const task = {
      id: uid,
      user_id: uid,
      kind: 'agent',
      goal: null,
      skill: null,
      params: null,
      model: null,
      created_at: now,
      finished_at: null,
    };
    expect(taskSchema.safeParse(task).success).toBe(true);
    expect(taskSchema.safeParse({ ...task, status: 'weird' }).success).toBe(false);
    // 작업별 토큰·$ 내역은 숫자만 받는다(D-40)
    const usage = {
      anthropic: {
        input_tokens: 10,
        output_tokens: 2,
        cache_read_input_tokens: 0,
        cache_creation_input_tokens: 0,
        usd: 0.00002,
      },
      kernel: { seconds: 30, usd: 0.004 },
    };
    expect(taskSchema.safeParse({ ...task, usage }).success).toBe(true);
    expect(taskSchema.safeParse({ ...task, usage: { ...usage, page: '본문' } }).success).toBe(
      false,
    );
    expect(
      taskSchema.safeParse({ ...task, usage: { ...usage, kernel: { seconds: -1, usd: 0 } } })
        .success,
    ).toBe(false);
    expect(
      approvalSchema.safeParse({
        id: uid,
        task_id: uid,
        user_id: uid,
        tier: 'x',
        action: 'a',
        summary: null,
        evidence: null,
        scope: null,
        decided_at: null,
      }).success,
    ).toBe(false);
  });
  test('프로필 학년 범위', () => {
    expect(
      profileSchema.safeParse({ id: uid, department: '융합전자공학부', grade: 0, created_at: now })
        .success,
    ).toBe(false);
  });
});

describe('permissions (D-95)', () => {
  const row = {
    id: uid,
    user_id: uid,
    site: 'learning.hanyang.ac.kr',
    action_kind: 'submit',
    until: null,
  };
  test('created_at과 source_approval_id는 없어도 되고, 있으면 모양을 지킨다', () => {
    expect(permissionSchema.safeParse(row).success).toBe(true);
    expect(
      permissionSchema.safeParse({ ...row, created_at: now, source_approval_id: uid }).success,
    ).toBe(true);
    expect(permissionSchema.safeParse({ ...row, source_approval_id: null }).success).toBe(true);
    expect(permissionSchema.safeParse({ ...row, created_at: '어제' }).success).toBe(false);
    expect(permissionSchema.safeParse({ ...row, source_approval_id: 'x' }).success).toBe(false);
  });
});

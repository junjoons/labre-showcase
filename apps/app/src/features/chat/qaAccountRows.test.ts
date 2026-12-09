import { describe, expect, it } from 'vitest';
import { qaCardRow, qaResultRow } from './qaAccountRows';

const CARD_ID = '<가림:uuid-17>';

describe('QA 대화 계정 행(D-626)', () => {
  it('부른 카드 행은 out·card_ref school_login:<id>이고 body는 받은 고정 글 그대로', () => {
    const card = {
      type: 'school_login' as const,
      site: 'naver' as const,
      card_id: CARD_ID,
      expires_at: '2026-12-10T00:00:00.000Z',
      variant: 'connect' as const,
      by: 'student' as const,
    };
    const row = qaCardRow(card, '네이버 계정을 연결해 주세요.', 0);
    expect(row.direction).toBe('out');
    expect(row.card_ref).toBe(`school_login:${CARD_ID}`);
    expect(row.card).toEqual(card);
    expect(row.body).toBe('네이버 계정을 연결해 주세요.');
  });

  it('결과 행에는 고정 글과 결과만 있고 아이디·비밀번호·주소 자리가 없다(약속 6-11)', () => {
    const row = qaResultRow(CARD_ID, 'saved', 'custom', 0);
    expect(row.direction).toBe('in');
    expect(row.card).toEqual({ type: 'school_login_result', card_id: CARD_ID, result: 'saved' });
    expect(row.card_ref).toBe(`school_login_result:${CARD_ID}`);
    const text = JSON.stringify(row);
    expect(text).not.toMatch(/https?:|origin|username|password|아이디/);
  });
});

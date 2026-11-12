import { describe, expect, it } from 'vitest';
import { AI_CONSENT, needsConsent } from './consent';

describe('AI 데이터 공유 동의 문구', () => {
  it('v1-beta 버전이 붙어 있고 서버 버전 형식과 맞다', () => {
    expect(AI_CONSENT.version).toBe('v1-beta');
    // 012_ai_consent.sql의 version 검사와 같은 식
    expect(AI_CONSENT.version).toMatch(/^v[0-9][a-z0-9.-]{0,31}$/);
  });

  it('카드가 요구한 항목을 담는다', () => {
    const all = [AI_CONSENT.intro, ...AI_CONSENT.items.flatMap((i) => [i.title, i.body])].join(
      '\n',
    );
    expect(all).toContain('Anthropic');
    expect(all).toContain('Kernel');
    expect(all).toContain('미국');
    expect(all).toContain('운영자');
    expect(all).toContain('틀릴 수');
    expect(all).toContain('LMS');
    expect(all).toContain('무료');
    expect(all).toContain('삭제');
    expect(all).toContain('기록이 남아요');
    expect(all).not.toContain('Labre도 못');
    expect(all).toContain('AWS');
    expect(all).toContain('설정');
  });
});

describe('needsConsent', () => {
  it('동의가 없으면 필요하다', () => {
    expect(needsConsent(null)).toBe(true);
  });
  it('지금 문구 버전에 동의했으면 필요 없다', () => {
    expect(needsConsent({ version: 'v1-beta', consentedAt: '2026-11-07T00:00:00Z' })).toBe(false);
  });
  it('이전 버전(v0-draft) 동의자는 다시 받는다', () => {
    expect(needsConsent({ version: 'v0-draft', consentedAt: 'x' })).toBe(true);
  });
  it('문구가 바뀌면(버전이 다르면) 다시 받는다', () => {
    expect(needsConsent({ version: 'v0-draft', consentedAt: 'x' }, 'v1')).toBe(true);
  });
});

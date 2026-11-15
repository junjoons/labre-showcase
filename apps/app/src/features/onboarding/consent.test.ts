import { describe, expect, it } from 'vitest';
import { AI_CONSENT, needsConsent } from './consent';

describe('AI 데이터 공유 동의 문구', () => {
  it('v2-beta 버전이 붙어 있고 서버 버전 형식과 맞다', () => {
    expect(AI_CONSENT.version).toBe('v2-beta');
    expect(AI_CONSENT.version).not.toBe('v1-beta');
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

  it('LMS 글 저장 항목과 끄는 법이 있다', () => {
    const item = AI_CONSENT.items.find((i) => i.title === 'LMS에서 읽은 글을 내 자료로 저장해요');
    expect(item).toBeDefined();
    for (const w of [
      '공지',
      '게시판 글',
      '코멘트',
      '성적',
      '메시지',
      '다른 학생이 볼 수 없',
      '로그',
    ]) {
      expect(item!.body).toContain(w);
    }
    const all = AI_CONSENT.items.map((i) => i.body).join('\n');
    expect(all).toContain('더 모으지 않아요');
    expect(all).toContain('모은 글까지 자료를 지울 수 있어요');
    expect(all).toContain('LMS 글');
  });

  it('모든 문장이 해요체이고 끝 부호로 끝난다', () => {
    const texts = [AI_CONSENT.intro, ...AI_CONSENT.items.flatMap((i) => [i.title, i.body])];
    for (const t of texts) {
      expect(t.trim()).toMatch(/[.요!?]$|[.!?]["”)]?$/);
    }
    for (const i of AI_CONSENT.items) {
      for (const sentence of i.body.split(/(?<=[.!?])\s+/)) {
        expect(sentence).toMatch(/[.!?]["”)]?$/);
        expect(sentence).toMatch(/(요|아니에요|니다)[.!?]["”)]?$/);
      }
    }
  });
});

describe('동의 문구 사실성(D-170)', () => {
  it('어느 항목에도 나만 볼 수 있 문구가 없다', () => {
    for (const i of AI_CONSENT.items) expect(i.body).not.toContain('나만 볼 수 있');
  });
  it('끄는 법 항목은 같은 말을 되풀이하지 않는다', () => {
    const off = AI_CONSENT.items.find((i) => i.title.includes('철회'))!;
    expect(off.body.split('AI 데이터 공유를 끄면').length - 1).toBe(1);
    expect(off.body.split('내 데이터 모두 삭제').length - 1).toBe(1);
  });
});

describe('needsConsent', () => {
  it('동의가 없으면 필요하다', () => {
    expect(needsConsent(null)).toBe(true);
  });
  it('지금 문구 버전에 동의했으면 필요 없다', () => {
    expect(needsConsent({ version: AI_CONSENT.version, consentedAt: '2026-11-07T00:00:00Z' })).toBe(
      false,
    );
  });
  it('v1-beta 동의자도 다시 받는다', () => {
    expect(needsConsent({ version: 'v1-beta', consentedAt: 'x' })).toBe(true);
  });
  it('이전 버전(v0-draft) 동의자는 다시 받는다', () => {
    expect(needsConsent({ version: 'v0-draft', consentedAt: 'x' })).toBe(true);
  });
  it('문구가 바뀌면(버전이 다르면) 다시 받는다', () => {
    expect(needsConsent({ version: 'v0-draft', consentedAt: 'x' }, 'v1')).toBe(true);
  });
});

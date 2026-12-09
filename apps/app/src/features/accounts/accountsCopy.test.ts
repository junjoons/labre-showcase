import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as copy from './accountsCopy';

const BANNED = ['위임', '매번 Face ID', '자동 사용'];
// 설명 글 속 낱말로만 허용한다. 화면 이름·버튼에는 쓰지 않는다.
const SAFE_WORD_ALLOWED = ['금고를 되살려요'];

function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

function noBanned(texts: string[]) {
  for (const text of texts) {
    for (const word of BANNED) expect(text).not.toContain(word);
    const stripped = SAFE_WORD_ALLOWED.reduce((acc, ok) => acc.split(ok).join(''), text);
    expect(stripped).not.toContain('금고');
  }
}

describe('accountsCopy', () => {
  it('상수 값', () => {
    expect(copy.ACCOUNTS_TITLE).toBe('연결된 계정');
    expect(copy.LOCK_LINE).toBe('비밀번호는 암호화돼 Labre도 못 봐요');
    expect(copy.STOP_ALL).toBe('모든 자동 로그인 멈추기');
    expect(copy.SECTION_SCHOOL).toBe('학교');
    expect(copy.SECTION_OTHERS).toBe('다른 사이트');
    expect(copy.SECTION_OTHERS_SUB).toBe('고르면 바로 넣어요');
    expect(copy.ROW_ADDRESS).toBe('목록에 없는 사이트');
    expect(copy.ROW_ADDRESS_SUB).toBe('주소로 넣기');
    expect(copy.BTN_CONNECTING).toBe('넣는 중…');
    expect(copy.BTN_DELETE).toBe('연결 끊고 지우기');
    expect(copy.PICKER_CATEGORIES.map((c) => c.label)).toEqual([
      '전체',
      '메일·커뮤니티',
      '시험·자격증',
      '생활',
    ]);
  });
  it('내보낸 모든 글에 금지 낱말이 없다', () => {
    const texts = strings(Object.values(copy));
    expect(texts.length).toBeGreaterThan(20);
    noBanned(texts);
  });
  it('화면 값을 만드는 소스 글에도 금지 낱말이 없다', () => {
    for (const file of [
      'accountsCopy.ts',
      'accountStatus.ts',
      'accountsListModel.ts',
      'accountDetailModel.ts',
    ]) {
      noBanned([readFileSync(new URL(`./${file}`, import.meta.url), 'utf8')]);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { CHIPS, chipLine, parseChipLine, parseLegacyHead, type ChipKey } from './chips';

const FIXED: [ChipKey, string, string, string][] = [
  ['assignment', '📝', '과제', 'kind'],
  ['discussion', '💬', '토론', 'kind'],
  ['video', '🎬', '출결 영상', 'kind'],
  ['other', '📌', '그 밖의 마감', 'kind'],
  ['notice', '📢', '공지', 'kind'],
  ['attendance', '🙋', '출결', 'kind'],
  ['overdue', '⏰', '지난 마감', 'time'],
  ['today', '📅', '오늘', 'time'],
  ['tomorrow', '📅', '내일', 'time'],
  ['later', '📅', '그 뒤', 'time'],
  ['next', '📅', '다음 마감', 'time'],
];

describe('CHIPS(칩 표기 공용 표)', () => {
  it('키마다 표시 이모지·고정 이름·묶음', () => {
    for (const [key, mark, name, group] of FIXED) expect(CHIPS[key]).toEqual({ mark, name, group });
    expect(CHIPS.course).toEqual({ mark: '📘', name: null, group: 'course' });
  });
  it('표시 이모지는 FE0F 없이 한 글자(코드 포인트 하나)', () => {
    for (const { mark } of Object.values(CHIPS)) {
      expect(mark).not.toContain('️');
      expect([...mark]).toHaveLength(1);
      expect(/\p{Emoji_Presentation}/u.test(mark)).toBe(true);
    }
  });
});

describe('chipLine', () => {
  it("'### <표시> <이름>[ · N개]'", () => {
    expect(chipLine('assignment', { count: 3 })).toBe('### 📝 과제 · 3개');
    expect(chipLine('video')).toBe('### 🎬 출결 영상');
    expect(chipLine('today', { count: 1 })).toBe('### 📅 오늘 · 1개');
    expect(chipLine('course', { label: '회로이론' })).toBe('### 📘 회로이론');
  });
  it('과목 이름은 마크다운 이스케이프하고 한 줄로', () => {
    expect(chipLine('course', { label: '디지털[1](x)' })).toBe('### 📘 디지털\\[1\\]\\(x\\)');
    expect(chipLine('course', { label: '회로\n이론' })).toBe('### 📘 회로 이론');
  });
  it('과목 이름 없이 과목 칩은 만들지 않는다', () => {
    expect(() => chipLine('course')).toThrow();
    expect(() => chipLine('course', { label: '  ' })).toThrow();
  });
  it('만든 줄은 다시 읽힌다', () => {
    for (const [key] of FIXED)
      expect(parseChipLine(chipLine(key, { count: 12 }))).toEqual({
        key,
        label: CHIPS[key].name,
        count: 12,
      });
    expect(parseChipLine(chipLine('course', { label: 'A_b*(c)' }))).toEqual({
      key: 'course',
      label: 'A_b*(c)',
      count: null,
    });
  });
});

describe('parseChipLine', () => {
  it('종류·때·과목 칩, 개수는 있으면 숫자', () => {
    expect(parseChipLine('### 📝 과제 · 3개')).toEqual({
      key: 'assignment',
      label: '과제',
      count: 3,
    });
    expect(parseChipLine('### 📅 그 뒤')).toEqual({ key: 'later', label: '그 뒤', count: null });
    expect(parseChipLine('### ⏰ 지난 마감 · 2개')).toEqual({
      key: 'overdue',
      label: '지난 마감',
      count: 2,
    });
    expect(parseChipLine('### 📘 전자기학 · 999개')).toEqual({
      key: 'course',
      label: '전자기학',
      count: 999,
    });
  });
  it('표에 없는 표시, 고정 이름이 아닌 종류·때는 null', () => {
    expect(parseChipLine('### 🚀 과제')).toBeNull();
    expect(parseChipLine('### 📝 숙제')).toBeNull();
    expect(parseChipLine('### 📅 모레')).toBeNull();
    expect(parseChipLine('### 과제')).toBeNull();
    expect(parseChipLine('## 📝 과제')).toBeNull();
    expect(parseChipLine('📝 과제')).toBeNull();
    expect(parseChipLine('### 📝️ 과제')).toBeNull();
  });
  it('과목 이름이 비었거나 이스케이프를 푼 뒤 40자 넘으면 null', () => {
    expect(parseChipLine('### 📘 ')).toBeNull();
    expect(parseChipLine('### 📘')).toBeNull();
    expect(parseChipLine(`### 📘 ${'가'.repeat(40)}`)).not.toBeNull();
    expect(parseChipLine(`### 📘 ${'가'.repeat(41)}`)).toBeNull();
    expect(parseChipLine(`### 📘 ${'\\('.repeat(40)}`)?.label).toBe('('.repeat(40));
  });
  it('개수가 0이거나 4자리 이상이면 null', () => {
    expect(parseChipLine('### 📝 과제 · 0개')).toBeNull();
    expect(parseChipLine('### 📝 과제 · 1000개')).toBeNull();
    expect(parseChipLine('### 📘 회로이론 · 0개')).toBeNull();
  });
});

describe('parseLegacyHead(지금 서버의 [머리] 줄)', () => {
  it('때 이름은 time, 그 밖은 과목', () => {
    expect(parseLegacyHead('[오늘]')).toEqual({ key: 'today', label: '오늘', count: null });
    expect(parseLegacyHead('[내일]')?.key).toBe('tomorrow');
    expect(parseLegacyHead('[그 뒤]')?.key).toBe('later');
    expect(parseLegacyHead('[지난 마감]')?.key).toBe('overdue');
    expect(parseLegacyHead('[다음 마감]')?.key).toBe('next');
    expect(parseLegacyHead('[회로이론]')).toEqual({
      key: 'course',
      label: '회로이론',
      count: null,
    });
  });
  it('서버가 이스케이프한 과목 이름을 풀어 읽는다', () => {
    expect(parseLegacyHead('[디지털논리설계\\(1\\)]')?.label).toBe('디지털논리설계(1)');
    expect(parseLegacyHead('[a\\]b]')?.label).toBe('a]b');
  });
  it('링크·이스케이프·여러 괄호·빈 이름은 머리가 아니다', () => {
    expect(parseLegacyHead('[과제](https://e.com)')).toBeNull();
    expect(parseLegacyHead('\\[회로이론]')).toBeNull();
    expect(parseLegacyHead('[a](b) [c]')).toBeNull();
    expect(parseLegacyHead('[a] [b]')).toBeNull();
    expect(parseLegacyHead('[ ]')).toBeNull();
    expect(parseLegacyHead('[]')).toBeNull();
    expect(parseLegacyHead('앞 [회로이론]')).toBeNull();
    expect(parseLegacyHead(`[${'가'.repeat(41)}]`)).toBeNull();
  });
});

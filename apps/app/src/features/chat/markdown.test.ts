import { describe, expect, it } from 'vitest';
import { chipLine } from '../../../../../packages/shared/src/templates/chips';
import { TYPE_SCALE } from '../../theme/textStyle';
import {
  a11yText,
  CHAT_BODY_VARIANT,
  CHAT_STRONG_VARIANT,
  headingVariant,
  isRich,
  paragraphLines,
  parseHeading,
  parseInline,
  parseMarkdown,
  safeHref,
} from './markdown';

const t = (text: string) => ({ type: 'text' as const, text });

describe('safeHref(링크 판정)', () => {
  it('http와 https만 연다', () => {
    expect(safeHref('https://example.com/a?b=1')).toBe('https://example.com/a?b=1');
    expect(safeHref('http://example.com')).toBe('http://example.com');
    expect(safeHref('  HTTPS://Example.com  ')).toBe('HTTPS://Example.com');
  });
  it('javascript·data·기타 스킴은 링크가 아니다', () => {
    for (const bad of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      ' javascript:alert(1)',
      'java\tscript:alert(1)',
      'java\nscript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:x',
      'file:///etc/passwd',
      'tel:123',
      'mailto:a@b.c',
      'intent://x',
      'labre://x',
      '//evil.example.com',
      '/relative',
      'example.com',
      'https:/nohost',
      'https://',
      '',
    ])
      expect(safeHref(bad), bad).toBeNull();
  });
  it('제어문자·공백이 들어 있으면 거부한다', () => {
    expect(safeHref('https://exa mple.com')).toBeNull();
    expect(safeHref('https://example.com/\u0000')).toBeNull();
    expect(safeHref('https://example.com/a\nb')).toBeNull();
  });
});

describe('parseInline', () => {
  it('굵게, 기울임, 인라인 코드', () => {
    expect(parseInline('a **b** c')).toEqual([
      t('a '),
      { type: 'strong', children: [t('b')] },
      t(' c'),
    ]);
    expect(parseInline('*i* and _j_')).toEqual([
      { type: 'em', children: [t('i')] },
      t(' and '),
      { type: 'em', children: [t('j')] },
    ]);
    expect(parseInline('use `npm i` now')).toEqual([
      t('use '),
      { type: 'code', text: 'npm i' },
      t(' now'),
    ]);
  });
  it('코드 안은 표기를 해석하지 않는다', () => {
    expect(parseInline('`**x**`')).toEqual([{ type: 'code', text: '**x**' }]);
  });
  it('중첩: 굵게 안의 기울임과 링크', () => {
    expect(parseInline('**a *b* c**')).toEqual([
      { type: 'strong', children: [t('a '), { type: 'em', children: [t('b')] }, t(' c')] },
    ]);
    expect(parseInline('**[x](https://e.com)**')).toEqual([
      { type: 'strong', children: [{ type: 'link', href: 'https://e.com', children: [t('x')] }] },
    ]);
  });
  it('닫히지 않은 표기는 글자 그대로', () => {
    expect(parseInline('**열기만')).toEqual([t('**열기만')]);
    expect(parseInline('*열기만')).toEqual([t('*열기만')]);
    expect(parseInline('`열기만')).toEqual([t('`열기만')]);
    expect(parseInline('[라벨](https://e.com')).toEqual([t('[라벨](https://e.com')]);
    expect(parseInline('[라벨만]')).toEqual([t('[라벨만]')]);
    expect(parseInline('**a *b** c*')).toBeDefined();
  });
  it('단어 안의 밑줄과 곱셈 별표는 기울임이 아니다', () => {
    expect(parseInline('snake_case_name')).toEqual([t('snake_case_name')]);
    expect(parseInline('2 * 3 * 4')).toEqual([t('2 * 3 * 4')]);
  });
  it('링크는 안전한 주소만, 악성 스킴은 원문 글자로 남긴다', () => {
    expect(parseInline('[공지](https://e.com/n)')).toEqual([
      { type: 'link', href: 'https://e.com/n', children: [t('공지')] },
    ]);
    const evil = parseInline('[클릭](javascript:alert(1))');
    expect(JSON.stringify(evil)).not.toContain('"link"');
    expect(evil.map((n) => ('text' in n ? n.text : '')).join('')).toBe(
      '[클릭](javascript:alert(1))',
    );
    expect(JSON.stringify(parseInline('[x](data:text/html;base64,AAA)'))).not.toContain('"link"');
    expect(JSON.stringify(parseInline('[x](  javascript:alert(1))'))).not.toContain('"link"');
    expect(JSON.stringify(parseInline('[x](JAVASCRIPT:alert(1))'))).not.toContain('"link"');
    expect(JSON.stringify(parseInline('![img](https://e.com/a.png)'))).not.toContain(
      '"type":"link"',
    );
  });
  it('주소에 괄호가 한 쌍 들어 있어도 읽는다', () => {
    expect(parseInline('[w](https://e.com/a_(b))')).toEqual([
      { type: 'link', href: 'https://e.com/a_(b)', children: [t('w')] },
    ]);
  });
  it('링크 라벨 안에 링크를 또 만들지 않는다', () => {
    const n = parseInline('[a [b](https://x.com) c](https://y.com)');
    const links = JSON.stringify(n).match(/"type":"link"/g) ?? [];
    expect(links.length).toBeLessThanOrEqual(1);
  });
  it('원시 HTML은 그리지 않고 글자로 둔다', () => {
    expect(parseInline('<b>x</b> <script>alert(1)</script>')).toEqual([
      t('<b>x</b> <script>alert(1)</script>'),
    ]);
    expect(parseInline('<a href="javascript:alert(1)">x</a>')).toEqual([
      t('<a href="javascript:alert(1)">x</a>'),
    ]);
  });
  it('백슬래시로 표기를 끈다', () => {
    expect(parseInline('\\*not em\\*')).toEqual([t('*not em*')]);
  });
  it('아주 깊은 중첩도 멈추지 않고 끝난다', () => {
    const deep = '**'.repeat(200) + 'x' + '**'.repeat(200);
    expect(parseInline(deep).length).toBeGreaterThan(0);
    const unclosed = '**a '.repeat(2000);
    const start = Date.now();
    parseInline(unclosed);
    expect(Date.now() - start).toBeLessThan(2000);
  });
});

describe('parseMarkdown', () => {
  it('문단과 줄바꿈', () => {
    expect(parseMarkdown('첫 줄\n둘째 줄\n\n새 문단')).toEqual([
      { type: 'paragraph', children: [t('첫 줄\n둘째 줄')] },
      { type: 'paragraph', children: [t('새 문단')] },
    ]);
  });
  it('제목 1~6단계', () => {
    expect(parseMarkdown('# 큰\n## 중\n###### 작')).toEqual([
      { type: 'heading', level: 1, children: [t('큰')] },
      { type: 'heading', level: 2, children: [t('중')] },
      { type: 'heading', level: 6, children: [t('작')] },
    ]);
    expect(parseMarkdown('#해시태그')).toEqual([{ type: 'paragraph', children: [t('#해시태그')] }]);
    expect(parseMarkdown('####### 일곱')[0]!.type).toBe('paragraph');
  });
  it('대화 마크다운 본문·굵게·제목은 chatBody·chatBodyStrong(17pt 이하)을 쓴다', () => {
    expect(CHAT_BODY_VARIANT).toBe('chatBody');
    expect(CHAT_STRONG_VARIANT).toBe('chatBodyStrong');
    expect(TYPE_SCALE[CHAT_BODY_VARIANT].size).toBe(17);
    expect(TYPE_SCALE[CHAT_STRONG_VARIANT].size).toBe(17);
    for (const level of [1, 2, 3, 4, 5, 6]) {
      expect(headingVariant(level)).toBe('chatBodyStrong');
      expect(TYPE_SCALE[headingVariant(level)].size).toBeLessThanOrEqual(17);
    }
  });
  it('비순서 목록', () => {
    expect(parseMarkdown('- 가\n* 나\n+ 다')).toEqual([
      {
        type: 'list',
        ordered: false,
        start: 1,
        items: [
          [{ type: 'paragraph', children: [t('가')] }],
          [{ type: 'paragraph', children: [t('나')] }],
          [{ type: 'paragraph', children: [t('다')] }],
        ],
      },
    ]);
  });
  it('순서 목록은 시작 번호를 지킨다', () => {
    const [l] = parseMarkdown('3. 셋\n4. 넷');
    expect(l).toMatchObject({ type: 'list', ordered: true, start: 3 });
    expect((l as { items: unknown[] }).items).toHaveLength(2);
  });
  it('목록 항목 안 인라인 서식과 이어지는 줄', () => {
    const [l] = parseMarkdown('- **굵게** 항목\n  이어지는 줄');
    expect(l).toMatchObject({ type: 'list' });
    const item = (l as { items: { type: string; children: unknown[] }[][] }).items[0]![0]!;
    expect(item.children[0]).toEqual({ type: 'strong', children: [t('굵게')] });
  });
  it('중첩 목록', () => {
    const [l] = parseMarkdown('- 가\n  - 가1\n  - 가2\n- 나');
    const items = (l as { items: { type: string }[][] }).items;
    expect(items).toHaveLength(2);
    expect(items[0]!.map((b) => b.type)).toEqual(['paragraph', 'list']);
  });
  it('목록 뒤 문단은 목록에 들어가지 않는다', () => {
    const blocks = parseMarkdown('- 가\n- 나\n\n끝 문단');
    expect(blocks.map((b) => b.type)).toEqual(['list', 'paragraph']);
  });
  it('코드 블록은 안을 해석하지 않는다', () => {
    expect(parseMarkdown('```ts\nconst a = **1**;\n# not heading\n```\n뒤')).toEqual([
      { type: 'code', lang: 'ts', text: 'const a = **1**;\n# not heading' },
      { type: 'paragraph', children: [t('뒤')] },
    ]);
  });
  it('닫히지 않은 코드 블록은 끝까지 코드다', () => {
    expect(parseMarkdown('```\n열기만\n- 목록 아님')).toEqual([
      { type: 'code', lang: '', text: '열기만\n- 목록 아님' },
    ]);
  });
  it('빈 입력', () => {
    expect(parseMarkdown('')).toEqual([]);
    expect(parseMarkdown('\n\n  \n')).toEqual([]);
  });
  it('원시 HTML 블록도 글자로 둔다', () => {
    expect(parseMarkdown('<div onclick="x()">hi</div>')).toEqual([
      { type: 'paragraph', children: [t('<div onclick="x()">hi</div>')] },
    ]);
  });
  it('너무 긴 글은 파싱하지 않고 평문 문단으로 둔다', () => {
    const long = '**x** '.repeat(5000);
    const out = parseMarkdown(long);
    expect(out).toHaveLength(1);
    expect(out[0]).toEqual({ type: 'paragraph', children: [t(long)] });
  });
  it('CRLF를 줄바꿈으로 읽는다', () => {
    expect(parseMarkdown('a\r\n\r\nb')).toHaveLength(2);
  });
});

describe('칩 줄(D-194)', () => {
  it("옛 앱은 '### 📝 과제 · 3개'를 굵은 제목 줄로 그린다(지금 제목 경로, 표기 고정)", () => {
    expect(parseHeading(chipLine('assignment', { count: 3 }))).toEqual({
      level: 3,
      children: [t('📝 과제 · 3개')],
    });
    expect(headingVariant(3)).toBe('chatBodyStrong');
    // 과목 이름의 표기 문자는 이스케이프되어 옛 앱에서도 링크·강조가 되지 않는다.
    expect(parseHeading(chipLine('course', { label: '[x](https://e.com)' }))).toEqual({
      level: 3,
      children: [t('📘 [x](https://e.com)')],
    });
  });
  it('칩 줄은 chip 블록, 아니면 지금처럼 제목', () => {
    expect(parseMarkdown('### 📝 과제 · 3개\n### 📘 회로이론')).toEqual([
      { type: 'chip', key: 'assignment', label: '과제', count: 3 },
      { type: 'chip', key: 'course', label: '회로이론', count: null },
    ]);
    expect(parseMarkdown('### 📝 숙제')).toEqual([
      { type: 'heading', level: 3, children: [t('📝 숙제')] },
    ]);
    expect(parseMarkdown('### 📝 과제 · 0개')[0]!.type).toBe('heading');
  });
  it('문단 첫 줄이 옛 머리면 칩 + 이어지는 줄은 비순서 목록 항목', () => {
    const blocks = parseMarkdown(
      '이번 주 마감 2건이에요.\n\n[오늘]\n[퀴즈 2](https://e.com/q) · 11/15(일) 23:59 · D-day\n\n[회로이론\\(1\\)]\n과제 3 · D-3\n과제 4 · D-4',
    );
    expect(blocks).toEqual([
      { type: 'paragraph', children: [t('이번 주 마감 2건이에요.')] },
      { type: 'chip', key: 'today', label: '오늘', count: null },
      {
        type: 'list',
        ordered: false,
        start: 1,
        items: [
          [
            {
              type: 'paragraph',
              children: [
                { type: 'link', href: 'https://e.com/q', children: [t('퀴즈 2')] },
                t(' · 11/15(일) 23:59 · D-day'),
              ],
            },
          ],
        ],
      },
      { type: 'chip', key: 'course', label: '회로이론(1)', count: null },
      {
        type: 'list',
        ordered: false,
        start: 1,
        items: [
          [{ type: 'paragraph', children: [t('과제 3 · D-3')] }],
          [{ type: 'paragraph', children: [t('과제 4 · D-4')] }],
        ],
      },
    ]);
  });
  it('문단 가운데의 [머리]·링크 줄·이스케이프는 머리가 아니다', () => {
    expect(parseMarkdown('앞 줄\n[오늘]')[0]!.type).toBe('paragraph');
    expect(parseMarkdown('[공지](https://e.com)\n다음')[0]!.type).toBe('paragraph');
    expect(parseMarkdown('\\[오늘]')).toEqual([{ type: 'paragraph', children: [t('[오늘]')] }]);
  });
  it('혼자 있는 옛 머리는 칩만', () => {
    expect(parseMarkdown('[다음 마감]')).toEqual([
      { type: 'chip', key: 'next', label: '다음 마감', count: null },
    ]);
  });
});

describe('글머리 •(D-194)', () => {
  it("'• '도 비순서 글머리, 다른 글머리와 한 목록", () => {
    const [l] = parseMarkdown('• 가\n- 나');
    expect(l).toMatchObject({ type: 'list', ordered: false });
    expect((l as { items: unknown[] }).items).toHaveLength(2);
  });
  it("'•'에 빈칸이 없으면 글자", () => {
    expect(parseMarkdown('•가')[0]!.type).toBe('paragraph');
  });
});

describe('paragraphLines(문단 안 줄 배열)', () => {
  it('줄바꿈마다 나누고 서식은 줄마다 이어 감싼다', () => {
    const [p] = parseMarkdown('첫 줄\n**굵게\n이어서** 끝\n셋째');
    expect(p!.type).toBe('paragraph');
    const lines = paragraphLines(p!.type === 'paragraph' ? p!.children : []);
    expect(lines).toEqual([
      [t('첫 줄')],
      [{ type: 'strong', children: [t('굵게')] }],
      [{ type: 'strong', children: [t('이어서')] }, t(' 끝')],
      [t('셋째')],
    ]);
  });
  it('한 줄이면 그대로 한 줄', () => {
    expect(paragraphLines([t('하나')])).toEqual([[t('하나')]]);
  });
  it('링크 라벨 안 줄바꿈도 같은 주소로 나눈다', () => {
    expect(
      paragraphLines([{ type: 'link', href: 'https://e.com', children: [t('a\nb')] }]),
    ).toEqual([
      [{ type: 'link', href: 'https://e.com', children: [t('a')] }],
      [{ type: 'link', href: 'https://e.com', children: [t('b')] }],
    ]);
  });
});

describe('isRich(넓은 말풍선 판정)', () => {
  it('목록·칩·제목·코드 블록이 있으면 true', () => {
    expect(isRich(parseMarkdown('- 가'))).toBe(true);
    expect(isRich(parseMarkdown('### 📝 과제'))).toBe(true);
    expect(isRich(parseMarkdown('## 제목'))).toBe(true);
    expect(isRich(parseMarkdown('```\nx\n```'))).toBe(true);
    expect(isRich(parseMarkdown('[오늘]'))).toBe(true);
  });
  it('세 줄 이상 문단이나 블록 3개 이상이면 true', () => {
    expect(isRich(parseMarkdown('가\n나\n다'))).toBe(true);
    expect(isRich(parseMarkdown('가\n\n나\n\n다'))).toBe(true);
  });
  it('짧은 말은 false', () => {
    expect(isRich(parseMarkdown('언제든 물어보세요.'))).toBe(false);
    expect(isRich(parseMarkdown('가\n나'))).toBe(false);
    expect(isRich(parseMarkdown('가\n\n나'))).toBe(false);
    expect(isRich(parseMarkdown('**굵게** [링크](https://e.com)'))).toBe(false);
    expect(isRich([])).toBe(false);
  });
});

describe('a11yText(말풍선 한 번에 읽기, D-236)', () => {
  it('문단·목록·제목을 줄로 이어 한 글로 읽는다(서식 표시는 뺀다)', () => {
    expect(a11yText(parseMarkdown('**가**는 `나`예요.\n\n1. 다\n2. 라\n\n## 마'))).toBe(
      '가는 나예요.\n다\n라\n마',
    );
    expect(a11yText(parseMarkdown('첫 줄\n둘째 줄\n\n셋째 문단'))).toBe(
      '첫 줄\n둘째 줄\n셋째 문단',
    );
  });
  it('링크가 있으면 null(링크를 따로 누를 수 있게 문단별로 둔다)', () => {
    expect(a11yText(parseMarkdown('가\n\n[공지](https://lms.example.com/n/1)'))).toBeNull();
    expect(a11yText(parseMarkdown('- **[공지](https://lms.example.com/n/1)**'))).toBeNull();
  });
  it('빈 글은 null', () => {
    expect(a11yText([])).toBeNull();
  });
});

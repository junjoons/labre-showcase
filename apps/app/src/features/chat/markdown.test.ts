import { describe, expect, it } from 'vitest';
import { headingVariant, parseInline, parseMarkdown, safeHref } from './markdown';

const t = (text: string) => ({ type: 'text', text });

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
  it('제목은 타입 스케일 변형으로', () => {
    expect(headingVariant(1)).toBe('title2');
    expect(headingVariant(2)).toBe('headline');
    expect(headingVariant(3)).toBe('bodyStrong');
    expect(headingVariant(6)).toBe('bodyStrong');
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

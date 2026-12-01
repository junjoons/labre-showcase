import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { liveHref } from '../live/liveAccess';
import { pushTarget } from '../push/route';
import {
  canonicalHref,
  resolveRoute,
  ROUTES,
  selectedTab,
  SETTINGS_HREF,
  TAB_BAR_CLEARANCE,
  TAB_ICON_PT,
  TAB_TINT,
  TABS,
  tabBarHiddenAt,
  tabMinimizeBehavior,
} from './routes';

const APP_DIR = fileURLToPath(new URL('../../app', import.meta.url));
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const routeFiles = walk(APP_DIR)
  .map((p) => relative(APP_DIR, p).replace(/\.tsx?$/, ''))
  .filter((f) => !/(^|\/)_layout$/.test(f));

describe('탭 바', () => {
  it('4칸: 대화·이번 주·녹음·설정 순서, URL은 / /week /record /settings', () => {
    expect(TABS.map((t) => [t.label, t.href])).toEqual([
      ['대화', '/'],
      ['이번 주', '/week'],
      ['녹음', '/record'],
      ['설정', '/settings'],
    ]);
  });
  it('각 칸은 SF Symbols 이름을 갖고 대화·녹음·설정은 선택하면 .fill', () => {
    for (const t of TABS) expect(t.sf.default).toMatch(/^[a-z.]+$/);
    expect(TABS[0]!.sf.selected).toBe('bubble.left.and.bubble.right.fill');
    expect(TABS[2]!.sf.selected).toBe('mic.fill');
    expect(TABS[3]!.sf.selected).toBe('gearshape.fill');
  });
  it('탭 칸마다 같은 이름의 라우트 파일이 있다', () => {
    for (const t of TABS) {
      const r = resolveRoute(t.href);
      expect(r?.kind).toBe('tab');
      expect(r?.tab).toBe(t.name);
      expect(routeFiles).toContain(r!.file);
    }
  });
});

describe('탭 바 모양', () => {
  it('선택 색 라이트 #0B6A51, 다크 #3CCB9C', () => {
    expect(TAB_TINT).toEqual({ light: '#0B6A51', dark: '#3CCB9C' });
  });
  it('아이콘만(D-159): 칸마다 글자는 숨기고 화면 낭독 이름은 칸 이름 그대로', () => {
    const tabs = readFileSync(join(APP_DIR, '(tabs)', '_layout.tsx'), 'utf8');
    expect(tabs.match(/<NativeTabs\.Trigger\.Label hidden \/>/g)?.length).toBe(1);
    expect(tabs).not.toMatch(/<NativeTabs\.Trigger\.Label>/);
    expect(tabs.match(/accessibilityLabel=\{t\.label\}/g)?.length).toBe(1);
    expect(tabs).toMatch(/TABS\.map\(/);
  });
  it('아이콘은 같은 SF Symbol을 시스템(약 24pt)보다 작은 TAB_ICON_PT로 그린 템플릿 PNG(@2x·@3x)', () => {
    expect(TAB_ICON_PT).toBeGreaterThanOrEqual(19);
    expect(TAB_ICON_PT).toBeLessThanOrEqual(21.6);
    const dir = fileURLToPath(new URL('../../../assets/tabs/', import.meta.url));
    const size = (f: string) => {
      const b = readFileSync(join(dir, f));
      return [b.readUInt32BE(16), b.readUInt32BE(20)];
    };
    const icons = fileURLToPath(new URL('./tabIcons.ts', import.meta.url));
    const iconSrc = readFileSync(icons, 'utf8');
    for (const t of TABS)
      for (const sym of new Set([t.sf.default, t.sf.selected])) {
        const base = sym.replace(/\./g, '-');
        const [w2, h2] = size(`${base}@2x.png`);
        const [w3, h3] = size(`${base}@3x.png`);
        expect([w3! / 3, h3! / 3]).toEqual([w2! / 2, h2! / 2]);
        // 캔버스 높이(pt)가 시스템 크기로 그린 그림(24pt medium: 26~31pt)보다 작다
        expect(h3! / 3).toBeLessThanOrEqual(28);
        expect(iconSrc).toContain(`assets/tabs/${base}.png`);
      }
    const tabs = readFileSync(join(APP_DIR, '(tabs)', '_layout.tsx'), 'utf8');
    expect(tabs).toMatch(/renderingMode="template"/);
    expect(tabs).not.toMatch(/ sf=\{/);
  });
  it('스크롤하면 줄어들고, 동작 줄이기에서는 줄어들지 않는다', () => {
    expect(tabMinimizeBehavior(false)).toBe('onScrollDown');
    expect(tabMinimizeBehavior(true)).toBe('never');
  });
  it('탭 레이아웃이 이 값들을 실제로 쓴다', () => {
    const tabs = readFileSync(join(APP_DIR, '(tabs)', '_layout.tsx'), 'utf8');
    expect(tabs).toMatch(/minimizeBehavior=\{tabMinimizeBehavior\(reduceMotion\)\}/);
    expect(tabs).toMatch(/tintColor=\{TAB_TINT\[scheme\]\}/);
  });
});

// D-258: 기억·알림 루틴은 설정 아래 하위 화면이라 탭 바가 내려간다. 되돌리기 띠는 탭 바 위가 아니라 홈 표시줄 위에 뜨는
// 공용 UndoBand가 되었다(예전 시험 '탭 바 높이만큼 올라와 있다'를 아래로 바꿨다).
describe('하위 화면에서는 탭 바를 내린다(D-258)', () => {
  it('설정 아래 하위 화면(기억·알림 루틴·금고)에서 내린다', () => {
    for (const p of ['/settings/memory', '/settings/routines', '/settings/vault'])
      expect(tabBarHiddenAt(p)).toBe(true);
  });
  it('뒤로 가서 탭 첫 화면으로 돌아오면 다시 보인다', () => {
    for (const p of ['/', '/week', '/record', '/settings']) expect(tabBarHiddenAt(p)).toBe(false);
  });
  it('경로 표의 settings 항목 전부가 내려가는 경로다(새 하위 화면도 표에 넣으면 따라온다)', () => {
    for (const r of ROUTES.filter((x) => x.kind === 'settings'))
      expect(tabBarHiddenAt(r.path)).toBe(true);
    for (const r of ROUTES.filter((x) => x.kind === 'tab'))
      expect(tabBarHiddenAt(r.path)).toBe(false);
  });
  it('탭 묶음이 지금 경로로 탭 바를 내린다(대화 승인 카드의 내림과 함께)', () => {
    const tabs = readFileSync(join(APP_DIR, '(tabs)', '_layout.tsx'), 'utf8');
    expect(tabs).toMatch(/tabBarHiddenAt\(usePathname\(\)\)/);
    expect(tabs).toMatch(/hidden=\{hidden \|\| sub\}/);
  });
  it('되돌리기 띠는 공용 UndoBand이고 탭 바 높이만큼 띄우지 않는다', () => {
    expect(TAB_BAR_CLEARANCE).toBeGreaterThanOrEqual(84);
    for (const f of ['../memory/MemoryScreen.tsx', '../routines/RoutinesScreen.tsx']) {
      const src = readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');
      expect(src).toContain('<UndoBand onUndo={restore} />');
      expect(src).toContain('paddingBottom: listEndPadding(!!undo)');
      expect(src).not.toContain('TAB_BAR_CLEARANCE');
    }
  });
});

describe('경로 표와 라우트 파일', () => {
  it('표의 모든 항목에 파일이 있고, 파일마다 표 항목이 있다', () => {
    expect([...routeFiles].sort()).toEqual(ROUTES.map((r) => r.file).sort());
  });
  it('(tabs) 그룹 파일은 탭·설정 하위만, 탭 위 화면은 그룹 밖이다', () => {
    for (const r of ROUTES) {
      expect(r.file.startsWith('(tabs)/')).toBe(r.kind === 'tab' || r.kind === 'settings');
    }
  });
});

describe('지금 URL이 그대로 열린다', () => {
  const same: [string, string][] = [
    ['/', '/'],
    ['/week', '/week'],
    ['/settings', '/settings'],
    ['/record', '/record'],
    ['/deadline/dl-circuit-w1', '/deadline/[id]'],
    ['/briefing', '/briefing'],
    ['/live', '/live'],
    ['/consent', '/consent'],
    ['/tester-notice', '/tester-notice'],
    ['/exam', '/exam'],
    ['/pad', '/pad'],
    ['/record-done', '/record-done'],
    ['/onboarding', '/onboarding'],
    ['/onboarding/department', '/onboarding/department'],
    ['/onboarding/notify', '/onboarding/notify'],
  ];
  it.each(same)('%s', (href, path) => {
    expect(resolveRoute(href)?.path).toBe(path);
    expect(canonicalHref(href)).toBe(href);
  });
  it('쿼리는 경로를 바꾸지 않는다', () => {
    expect(resolveRoute('/live?task=t-1')?.path).toBe('/live');
    expect(resolveRoute('/?task=t-1')?.path).toBe('/');
  });
  it('모르는 경로는 null', () => {
    expect(resolveRoute('/nope')).toBeNull();
    expect(resolveRoute('/settings/nope')).toBeNull();
  });
});

describe('설정 하위 화면', () => {
  it('새 URL은 설정 칸이 선택된 채 열린다', () => {
    for (const href of Object.values(SETTINGS_HREF)) {
      expect(resolveRoute(href)?.kind).toBe('settings');
      expect(selectedTab(href)).toBe('settings');
    }
    expect(SETTINGS_HREF).toEqual({
      memory: '/settings/memory',
      routines: '/settings/routines',
      vault: '/settings/vault',
    });
  });
  it('옛 URL 파일, 대화 칩·루틴 카드·설정 행이 새 URL 문자열을 쓴다', () => {
    const read = (f: string) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');
    for (const n of ['memory', 'routines', 'vault']) {
      expect(read(`../../app/${n}.tsx`)).toContain(`<Redirect href="/settings/${n}" withAnchor />`);
    }
    expect(read('../chat/cards/MemoryChips.tsx')).toContain(
      "router.push('/settings/memory', { withAnchor: true })",
    );
    expect(read('../chat/cards/RoutineCards.tsx')).toContain(
      "router.push('/settings/routines', { withAnchor: true })",
    );
    const settings = read('../settings/SettingsScreen.tsx');
    for (const n of ['memory', 'routines', 'vault']) {
      expect(settings).toContain(`router.push('/settings/${n}')`);
    }
  });
  it('옛 URL /memory /routines /vault는 새 URL로 리다이렉트된다', () => {
    expect(canonicalHref('/memory')).toBe('/settings/memory');
    expect(canonicalHref('/routines')).toBe('/settings/routines');
    expect(canonicalHref('/vault')).toBe('/settings/vault');
    expect(selectedTab('/vault')).toBe('settings');
  });
});

describe('탭 위에 덮는 화면과 탭 밖', () => {
  it('마감 상세·브리핑·라이브·동의·시험·녹음 끝은 탭 바가 없다', () => {
    for (const href of ['/deadline/x', '/briefing', '/live', '/consent', '/exam', '/record-done']) {
      expect(resolveRoute(href)?.kind).toBe('cover');
      expect(selectedTab(href)).toBeNull();
    }
  });
  it('온보딩·로그인은 탭 밖', () => {
    for (const href of ['/onboarding', '/onboarding/notify', '/sign-in']) {
      expect(resolveRoute(href)?.kind).toBe('outside');
    }
  });
});

describe('푸시 payload가 여는 화면', () => {
  const opens = (data: Parameters<typeof pushTarget>[0]) => {
    const t = pushTarget(data);
    if (t?.kind !== 'route') return null;
    const r = resolveRoute(t.href);
    return r ? `${r.kind}:${r.path}` : null;
  };
  it('종류별 href가 열리는 화면', () => {
    expect(opens({ type: 'deadline', id: 'a1' })).toBe('cover:/deadline/[id]');
    expect(opens({ type: 'check', id: 'a1' })).toBe('cover:/deadline/[id]');
    expect(opens({ type: 'change' })).toBe('tab:/');
    expect(opens({ type: 'weekly' })).toBe('cover:/briefing');
    expect(opens({ type: 'test' })).toBe('tab:/');
    expect(opens({ type: 'week' })).toBe('tab:/week');
    expect(opens({ type: 'handoff', id: 't-1' })).toBe('cover:/live');
    expect(opens({ type: 'approval', id: 't-1' })).toBe('tab:/');
    expect(opens({ type: 'approval' })).toBe('tab:/');
  });
  it('외부 링크·모르는 종류는 앱 화면을 열지 않는다', () => {
    expect(opens({ type: 'link', url: 'https://e.com' })).toBeNull();
    expect(opens({ type: 'x' })).toBeNull();
    expect(opens(null)).toBeNull();
  });
  it('live 링크도 표에 있다', () => {
    expect(resolveRoute(liveHref('t-1'))?.path).toBe('/live');
  });
});

describe('로그인 보호', () => {
  const layout = readFileSync(join(APP_DIR, '_layout.tsx'), 'utf8');
  const protectedBlock =
    /<Stack\.Protected guard=\{signedIn\}>([\s\S]*?)<\/Stack\.Protected>/.exec(layout)?.[1] ?? '';
  const guestBlock =
    /<Stack\.Protected guard=\{!signedIn\}>([\s\S]*?)<\/Stack\.Protected>/.exec(layout)?.[1] ?? '';
  const names = (s: string) => [...s.matchAll(/\bname="([^"]+)"/g)].map((m) => m[1]!);

  it('(tabs) 그룹이 signedIn 보호 안에 있고 로그인 화면은 밖에 있다', () => {
    expect(names(protectedBlock)).toContain('(tabs)');
    expect(names(guestBlock)).toEqual(['sign-in']);
  });
  it('탭 그룹 밖 라우트 파일도 모두 보호 안에 있다(sign-in 제외)', () => {
    const top = new Set(ROUTES.filter((r) => !r.file.startsWith('(tabs)/')).map((r) => r.file));
    top.delete('sign-in');
    for (const f of top) expect(names(protectedBlock)).toContain(f);
  });
  it('탭 레이아웃은 자기 보호를 따로 두지 않는다(루트 보호 하나가 지킨다)', () => {
    const tabs = readFileSync(join(APP_DIR, '(tabs)', '_layout.tsx'), 'utf8');
    expect(tabs).not.toMatch(/Protected/);
    expect(tabs).toMatch(/NativeTabs/);
  });
});

// 앱 경로 표(D-89). URL 문자열은 푸시 route.ts, 대화 카드 링크, QA -qaRoute가 함께 쓰므로 바뀌지 않는다.
// 이 표가 라우트 파일과 어긋나면 routes.test.ts가 잡는다.

export type TabName = 'index' | 'week' | 'record' | 'settings';

/** tab: 탭 바 4칸 | settings: 설정 탭 안 하위 화면 | cover: 탭 위에 덮는 화면(탭 바 없음) | outside: 탭 밖(온보딩·로그인) | redirect: 옛 URL */
export type RouteKind = 'tab' | 'settings' | 'cover' | 'outside' | 'redirect';

export type RouteEntry = {
  /** 열리는 URL. [id]는 한 구간. */
  path: string;
  /** apps/app/src/app 아래 파일(확장자 제외). */
  file: string;
  kind: RouteKind;
  tab?: TabName;
  /** redirect일 때 실제로 여는 URL. */
  to?: string;
};

export const SETTINGS_HREF = {
  memory: '/settings/memory',
  routines: '/settings/routines',
  vault: '/settings/vault',
} as const;

/** 대화 위쪽 제목 칩이 여는 설정 탭 */
export const SETTINGS_TAB_HREF = '/settings' as const;

export const ROUTES: readonly RouteEntry[] = [
  { path: '/', file: '(tabs)/index', kind: 'tab', tab: 'index' },
  { path: '/week', file: '(tabs)/week', kind: 'tab', tab: 'week' },
  { path: '/record', file: '(tabs)/record', kind: 'tab', tab: 'record' },
  { path: '/settings', file: '(tabs)/settings/index', kind: 'tab', tab: 'settings' },
  { path: SETTINGS_HREF.memory, file: '(tabs)/settings/memory', kind: 'settings', tab: 'settings' },
  {
    path: SETTINGS_HREF.routines,
    file: '(tabs)/settings/routines',
    kind: 'settings',
    tab: 'settings',
  },
  { path: SETTINGS_HREF.vault, file: '(tabs)/settings/vault', kind: 'settings', tab: 'settings' },
  // 연결된 계정 하위 화면(D-619). 정해진 이름이 [id]보다 먼저다.
  {
    path: '/settings/vault/sites',
    file: '(tabs)/settings/vault/sites',
    kind: 'settings',
    tab: 'settings',
  },
  {
    path: '/settings/vault/address',
    file: '(tabs)/settings/vault/address',
    kind: 'settings',
    tab: 'settings',
  },
  {
    path: '/settings/vault/[id]',
    file: '(tabs)/settings/vault/[id]',
    kind: 'settings',
    tab: 'settings',
  },
  { path: '/memory', file: 'memory', kind: 'redirect', to: SETTINGS_HREF.memory },
  { path: '/routines', file: 'routines', kind: 'redirect', to: SETTINGS_HREF.routines },
  { path: '/vault', file: 'vault', kind: 'redirect', to: SETTINGS_HREF.vault },
  { path: '/briefing', file: 'briefing', kind: 'cover' },
  { path: '/deadline/[id]', file: 'deadline/[id]', kind: 'cover' },
  { path: '/live', file: 'live', kind: 'cover' },
  { path: '/consent', file: 'consent', kind: 'cover' },
  { path: '/tester-notice', file: 'tester-notice', kind: 'cover' },
  { path: '/exam', file: 'exam', kind: 'cover' },
  { path: '/pad', file: 'pad', kind: 'cover' },
  { path: '/record-done', file: 'record-done', kind: 'cover' },
  { path: '/onboarding', file: 'onboarding/index', kind: 'outside' },
  { path: '/onboarding/department', file: 'onboarding/department', kind: 'outside' },
  { path: '/onboarding/notify', file: 'onboarding/notify', kind: 'outside' },
  { path: '/sign-in', file: 'sign-in', kind: 'outside' },
];

/**
 * 이 경로에서 아래 탭 바를 내리는지(D-258). 설정 탭 아래로 들어간 하위 화면(기억·알림 루틴·금고)은 내리고,
 * 탭 첫 화면으로 돌아오면 다시 보인다. 내려간 화면에서는 위 뒤로 버튼이 유일한 유리 층이다.
 */
export function tabBarHiddenAt(pathname: string): boolean {
  return resolveRoute(pathname)?.kind === 'settings';
}

/** 탭 바 4칸의 순서와 겉모습. 아이콘은 SF Symbols, 선택하면 .fill(일정 달력은 .fill이 없는 모양이라 그대로).
 * 탭 바에는 글자 없이 아이콘만 보이고 label은 화면 낭독 이름이다(D-159). 아이콘 그림은 tabIcons.ts. */
export const TABS = [
  {
    name: 'index',
    href: '/',
    label: '대화',
    sf: { default: 'bubble.left.and.bubble.right', selected: 'bubble.left.and.bubble.right.fill' },
  },
  {
    name: 'week',
    href: '/week',
    label: '일정',
    sf: { default: 'calendar', selected: 'calendar' },
  },
  { name: 'record', href: '/record', label: '녹음', sf: { default: 'mic', selected: 'mic.fill' } },
  {
    name: 'settings',
    href: '/settings',
    label: '설정',
    sf: { default: 'gearshape', selected: 'gearshape.fill' },
  },
] as const;

/** 탭 바가 화면 아래를 덮는 높이(바 62 + 아래 간격 22 + 여유). 화면 아래에 붙여 띄우는 바(되돌리기 바)가 이만큼 올라와야 가려지지 않는다. */
export const TAB_BAR_CLEARANCE = 92;

/** 선택한 탭 색(시스템 tint). 라이트 #0B6A51, 다크 #3CCB9C. */
export const TAB_TINT = { light: '#0B6A51', dark: '#3CCB9C' } as const;
/** 스크롤하면 줄어든다. 동작 줄이기가 켜져 있으면 줄어드는 움직임을 끈다. */
export const tabMinimizeBehavior = (reduceMotion: boolean): 'onScrollDown' | 'never' =>
  reduceMotion ? 'never' : 'onScrollDown';
/** 탭 아이콘 크기(pt, SF Symbol pointSize). 시스템 기본(약 24pt)보다 약 15% 작게(D-159, 주인 11/14). */
export const TAB_ICON_PT = 20;

const segmentsOf = (href: string) =>
  href
    .replace(/[?#].*$/, '')
    .split('/')
    .filter(Boolean);

/** href가 여는 라우트 항목. 모르는 경로면 null. 쿼리(?task=)는 무시한다. */
export function resolveRoute(href: string): RouteEntry | null {
  const segs = segmentsOf(href);
  return (
    ROUTES.find((r) => {
      const want = segmentsOf(r.path);
      return (
        want.length === segs.length && want.every((w, i) => /^\[.*\]$/.test(w) || w === segs[i])
      );
    }) ?? null
  );
}

/** 옛 URL이면 새 URL, 아니면 그대로. */
export function canonicalHref(href: string): string {
  const r = resolveRoute(href);
  return r?.kind === 'redirect' && r.to ? r.to : href;
}

/** 이 href가 열렸을 때 탭 바에서 선택되는 칸. 탭 위에 덮는 화면·탭 밖이면 null. */
export function selectedTab(href: string): TabName | null {
  const r = resolveRoute(canonicalHref(href));
  return r?.tab ?? null;
}

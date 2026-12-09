import { seoulYmd } from '../../../../../packages/shared/src/date/seoul';
import {
  ACCOUNT_SITES,
  siteKeySchema,
  type AccountSiteCategory,
  type AccountSiteKey,
} from '../../../../../packages/shared/src/account-sites';
import {
  accountStatus,
  rowAction,
  rowSub,
  rowSubTone,
  seoulHm,
  seoulMonthDay,
  siteInfoOf,
  STATUS_LABEL,
  statusTone,
  type AccountItemInput,
  type AccountStatus,
  type RowAction,
  type StatusToneName,
  type SubTone,
} from './accountStatus';
import { SECTION_OTHERS_SUB, SECTION_OTHERS_SUB_CONNECTED } from './accountsCopy';

export interface ListInput {
  items: AccountItemInput[];
  hints: Record<string, string>;
  stoppedAt: string | null;
  recoveryUnacked: boolean;
  log: { at: string; label: string }[];
  nowMs: number;
}

export interface AccountRow {
  id: string;
  siteKey: AccountSiteKey | 'custom';
  name: string;
  sub: string;
  subTone: SubTone;
  status: AccountStatus;
  tag: { label: string; tone: StatusToneName };
  action: RowAction;
}

export interface ListView {
  count: number;
  summary: { text: string; emphasis?: { text: string; tone: 'changed' | 'check' } };
  schoolRows: AccountRow[];
  siteRows: AccountRow[];
  security: { recovery: { sub: string }; log: { sub: string } };
  stoppedBand: { title: string; body: string; action: string } | null;
  showStopAll: boolean;
  empty: boolean;
}

const STATUS_ORDER: Record<AccountStatus, number> = { password: 0, check: 1, ok: 2, each: 3 };

function isStopped(input: Pick<ListInput, 'items' | 'stoppedAt'>): boolean {
  const { items, stoppedAt } = input;
  return (
    items.length > 0 &&
    !items.some((i) => i.policy === 'auto') &&
    stoppedAt !== null &&
    Number.isFinite(Date.parse(stoppedAt))
  );
}

function rowOf(item: AccountItemInput, hints: Record<string, string>, nowMs: number): AccountRow {
  const site = siteInfoOf(item);
  const status = accountStatus(item, nowMs);
  return {
    id: item.id,
    siteKey: site.siteKey,
    name: site.name,
    sub: rowSub(item, site, hints[item.id], nowMs),
    subTone: rowSubTone(status),
    status,
    tag: { label: STATUS_LABEL[status], tone: statusTone[status] },
    action: rowAction(status),
  };
}

function sortRows(rows: AccountRow[]): AccountRow[] {
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => STATUS_ORDER[a.row.status] - STATUS_ORDER[b.row.status] || a.index - b.index)
    .map((x) => x.row);
}

function logSub(log: ListInput['log'], nowMs: number): string {
  const today = seoulYmd(new Date(nowMs));
  const counts = new Map<string, number>();
  let total = 0;
  for (const entry of log) {
    const t = Date.parse(entry.at);
    if (!Number.isFinite(t) || seoulYmd(new Date(t)) !== today) continue;
    total += 1;
    counts.set(entry.label, (counts.get(entry.label) ?? 0) + 1);
  }
  if (total === 0) return '오늘은 쓰지 않았어요';
  const ranked = [...counts].sort((a, b) => b[1] - a[1]);
  if (ranked.length === 1) return `오늘 ${total}번 · ${ranked[0]![0]}`;
  const top = ranked
    .slice(0, 2)
    .map(([label, n]) => `${label.replace(/ 계정$/, '')} ${n}`)
    .join(', ');
  const rest = ranked.length - 2;
  return `오늘 ${total}번 · ${top}${rest > 0 ? ` 외 ${rest}곳` : ''}`;
}

export function listView(input: ListInput): ListView {
  const { items, hints, nowMs } = input;
  const rows = items.map((item) => rowOf(item, hints, nowMs));
  const stopped = isStopped(input);
  const n = items.length;
  const passwordCount = rows.filter((r) => r.status === 'password').length;
  const checkCount = rows.filter((r) => r.status === 'check').length;

  let summary: ListView['summary'];
  if (n === 0) summary = { text: 'Labre가 대신 로그인할 계정이에요' };
  else if (passwordCount > 0) {
    summary = {
      text: `${n}개 연결 · `,
      emphasis: { text: `${passwordCount}개는 비밀번호 확인이 필요해요`, tone: 'changed' },
    };
  } else if (checkCount > 0) {
    summary = {
      text: `${n}개 연결 · `,
      emphasis: { text: `${checkCount}개는 자동 로그인을 다시 켜야 해요`, tone: 'check' },
    };
  } else if (stopped) summary = { text: `${n}개 연결 · 자동 로그인 멈춤` };
  else summary = { text: `${n}개 연결됨` };

  return {
    count: n,
    summary,
    schoolRows: sortRows(rows.filter((r) => r.siteKey === 'hanyang')),
    siteRows: sortRows(rows.filter((r) => r.siteKey !== 'hanyang')),
    security: {
      recovery: {
        sub: input.recoveryUnacked ? '복구 코드 없음 · 만들기' : '만들어 둠 · 잃었으면 새로 만들기',
      },
      log: { sub: logSub(input.log, nowMs) },
    },
    stoppedBand: stopped
      ? {
          title: `${seoulMonthDay(Date.parse(input.stoppedAt!))} ${seoulHm(Date.parse(input.stoppedAt!))}에 모두 멈췄어요`,
          body: 'Labre는 쓸 때마다 물어봐요. 다시 켜도 비밀번호를 다시 넣지 않아도 돼요.',
          action: '모두 다시 켜기',
        }
      : null,
    showStopAll: items.some((i) => i.policy === 'auto'),
    empty: n === 0,
  };
}

export interface SettingsRowView {
  text: string;
  tone: 'secondary' | 'changed' | 'check';
  /** 아이콘을 쌓을 사이트 키(최대 4개, 입력 순서) */
  siteKeys: (AccountSiteKey | 'custom')[];
}

export function settingsRowView(
  input: Pick<ListInput, 'items' | 'stoppedAt' | 'nowMs'>,
): SettingsRowView {
  const { items, nowMs } = input;
  const siteKeys = items.slice(0, 4).map((i) => siteInfoOf(i).siteKey);
  const withStatus = items.map((item) => ({ item, status: accountStatus(item, nowMs) }));
  const passwords = withStatus.filter((x) => x.status === 'password');
  const checks = withStatus.filter((x) => x.status === 'check');
  const nameOf = (x: { item: AccountItemInput }) => siteInfoOf(x.item).name;

  if (items.length === 0) return { text: '학교 계정 연결하기', tone: 'secondary', siteKeys };
  if (passwords.length > 0) {
    const first = nameOf(passwords[0]!);
    const text =
      passwords.length === 1
        ? `${first} 비밀번호 확인이 필요해요`
        : `${first} 외 ${passwords.length - 1}개 확인이 필요해요`;
    return { text, tone: 'changed', siteKeys };
  }
  if (checks.length > 0) {
    return { text: `${nameOf(checks[0]!)} 자동 로그인을 다시 켜 주세요`, tone: 'check', siteKeys };
  }
  if (isStopped(input)) return { text: '자동 로그인 멈춤', tone: 'secondary', siteKeys };
  return { text: `${items.length}개 연결됨`, tone: 'secondary', siteKeys };
}

export type PickerCategory = 'all' | Exclude<AccountSiteCategory, 'school'>;

export interface SitePickerRow {
  siteKey: AccountSiteKey;
  name: string;
  tasks: string;
  category: AccountSiteCategory;
}

/** 아직 연결 안 한 목록 사이트(한양대는 학교 구역이라 제외) */
export function sitePickerRows(
  connectedSiteKeys: readonly AccountSiteKey[],
  query: string,
  category: PickerCategory,
): SitePickerRow[] {
  const q = query.trim().toLowerCase();
  const rows: SitePickerRow[] = [];
  for (const siteKey of siteKeySchema.options) {
    const site = ACCOUNT_SITES[siteKey] as (typeof ACCOUNT_SITES)[AccountSiteKey];
    if (site.category === 'school' || connectedSiteKeys.includes(siteKey)) continue;
    if (category !== 'all' && site.category !== category) continue;
    const hay = [site.label, site.domain, site.origin].map((s) => s.toLowerCase());
    if (q !== '' && !hay.some((s) => s.includes(q))) continue;
    rows.push({ siteKey, name: site.label, tasks: site.tasks, category: site.category });
  }
  return rows;
}

/** 목록 '다른 사이트' 줄 아래 짧은 일 목록(시안 SV.task). 긴 tasks 문장은 상세·고르기 화면에서 쓴다. */
const SHORT_SITE_TASKS: Record<AccountSiteKey, string> = {
  hanyang: '과제·마감 확인, 강의자료·공지 읽기',
  naver: '메일 확인·카페 글 찾기',
  google: '지메일·드라이브 찾기',
};

export function shortSiteTasks(siteKey: AccountSiteKey): string {
  return SHORT_SITE_TASKS[siteKey];
}

/** '다른 사이트' 구역 설명: 처음(빈 목록)은 고르면 바로 넣는다는 말, 하나라도 연결한 뒤에는 얻는 것을 말한다. */
export function othersSectionSub(hasConnected: boolean): string {
  return hasConnected ? SECTION_OTHERS_SUB_CONNECTED : SECTION_OTHERS_SUB;
}

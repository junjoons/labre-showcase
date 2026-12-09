import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  QA_ACCOUNTS_ROW_SCENES,
  qaAccountsRowInput,
  readQaAccountsRow,
  readQaSettingsScroll,
  readQaSettingsScrollY,
} from './qaSettingsScene';
import { accountsRowView } from './sections/model';

// D-250: 설정 화면은 실제 동작과 이어진 줄만 그린다. 화면 렌더러가 없어 소스로 확인한다.
const at = (f: string) => fileURLToPath(new URL(f, import.meta.url));
const src = readFileSync(at('./SettingsScreen.tsx'), 'utf8');

/** `<GroupRow ... />` 한 덩어리씩. 중괄호 안의 `/>`(예: right={<View />})는 건너뛴다. */
function groupRows(s: string): string[] {
  const out: string[] = [];
  let i = s.indexOf('<GroupRow');
  while (i !== -1) {
    let depth = 0;
    let j = i;
    for (; j < s.length; j++) {
      const c = s[j];
      if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (depth === 0 && c === '/' && s[j + 1] === '>') break;
    }
    out.push(s.slice(i, j + 2));
    i = s.indexOf('<GroupRow', j);
  }
  return out;
}

describe('설정 화면: 뺀 항목은 그려지지 않는다', () => {
  const gone: [string, string[]][] = [
    ['하루 전 알림 시각', ['하루 전 알림 시각']],
    ['변경 알림', ['변경 알림', '8–21시']],
    ['조용한 시간', ['조용한 시간', 'QUIET_HOURS']],
    ['카카오 알림톡', ['카카오 알림톡', 'setTalk']],
    ['관심 항목 묶음', ['관심 항목', 'INTERESTS', 'setInterests']],
    ['행동 허용 범위 묶음', ['행동 허용 범위', '항상 허용']],
    ['예전 일일 사용량 묶음(D-252 오늘 사용량 카드로 바뀜)', ['일일 사용량']],
    [
      '구독 묶음',
      [
        '구독',
        'Labre Plus',
        '무료·Plus 비교',
        'Plus 시작하기',
        '다시 구독하기',
        'CancelPlusSheet',
        'usePlan',
        "'/plan'",
      ],
    ],
    ['검증되지 않은 알림 묶음 설명(주 5건 예산은 발송 경로에 걸려 있지 않다)', ['주 5건']],
  ];
  it.each(gone)('%s', (_name, words) => {
    for (const w of words) expect(src).not.toContain(w);
  });

  it('구독 해지 시트와 /plan 화면 파일이 없다', () => {
    expect(existsSync(at('./sheets/CancelPlusSheet.tsx'))).toBe(false);
    expect(existsSync(at('../../app/plan.tsx'))).toBe(false);
    expect(existsSync(at('../plan'))).toBe(false);
  });
});

describe('설정 화면: 남은 줄은 누르면 무엇인가 되거나 실제 값을 보인다', () => {
  const rows = groupRows(src);
  // 체험 모드 줄은 라벨 자체가 지금 상태(체험 모드 켜짐)를 보이는 줄이다.
  const STATE_LABEL = ['R.demo[0]'];
  it('줄을 찾았다', () => {
    expect(rows.length).toBeGreaterThanOrEqual(7);
  });
  it.each(rows.map((r) => [r.replace(/\s+/g, ' ').slice(0, 70), r]))('%s', (_head, row) => {
    const acts = /onPress=/.test(row) || /<Switch/.test(row);
    const shows = /value=\{/.test(row);
    const state = STATE_LABEL.some((l) => row.includes(l));
    expect(acts || shows || state).toBe(true);
  });
  it('화살표만 있고 누름이 없는 줄이 없다', () => {
    for (const r of rows) if (r.includes('chevron-right')) expect(r).toMatch(/onPress=/);
  });
});

describe('설정 화면: 이번 주 사용량 카드(D-252, D-259 시안)', () => {
  const card = readFileSync(at('./UsageCard.tsx'), 'utf8');
  it('프로필 바로 아래 묶음으로 그린다', () => {
    expect(src).toContain('usage: <UsageCard />');
  });
  it('누를 수 없고 화살표가 없다', () => {
    expect(card).not.toMatch(/onPress|Pressable|chevron/);
  });
  it('빨강·큰 제목(34)을 쓰지 않는다. 남은 양 큰 글자는 27/700(title1)', () => {
    expect(card).not.toMatch(/red|danger|destructive|largeTitle/);
    expect(card).toContain('variant="title1"');
  });
  it('막대는 높이 8, 강조색으로 쓴 퍼센트만큼 채운다', () => {
    expect(card).toMatch(/height: 8/);
    expect(card).toContain('width: `${percent}%`');
    expect(card).toContain('const percent = ready ? v.percent : 0;');
    expect(card).toContain('backgroundColor: colors.accent');
    expect(card).toMatch(/accessibilityValue=\{\{ min: 0, max: 100, now: percent \}\}/);
  });
  it('공용 Card를 쓰고 화면에 들어올 때마다 다시 읽는다', () => {
    expect(card).toContain('<Card');
    expect(card).toMatch(/useIsFocused\(\)/);
    expect(card).toContain('getUsageWeek()');
  });
  it('카드 소스에 돈 액수 글자가 없다', () => {
    expect(card).not.toMatch(/\$\{?[0-9]|달러|USD|KRW|원\b/);
  });
});

describe('설정 첫 화면 구성(D-259 시안)', () => {
  it('제목 21/700, 34 큰 제목 없음', () => {
    expect(src).toContain('variant={TAB_TITLE_VARIANT}');
    expect(src).not.toMatch(/largeTitle/);
  });
  it('묶음 이름은 시안 그대로', () => {
    for (const g of ['연결과 보안', '알림과 기억', '화면', '데이터', '테스트', '계정', '체험 모드'])
      expect(src).toContain(`label="${g}"`);
    expect(src).not.toContain('label="알림"');
    expect(src).not.toContain('label="내 정보"');
  });
  it('줄마다 선 아이콘이 있다(SETTINGS_ROWS를 펼친다)', () => {
    for (const r of groupRows(src)) expect(r).toMatch(/\{\.\.\.R\.[a-zA-Z]+\[\d\]\}/);
  });
  it('빨강은 내 데이터 모두 삭제 줄뿐이다(로그아웃은 보통 글자, 화살표 없는 동작 줄)', () => {
    const danger = groupRows(src).filter((r) => r.includes('tone="danger"'));
    expect(danger).toHaveLength(1);
    expect(danger[0]).toContain('R.account[1]');
    const logout = groupRows(src).find((r) => r.includes('R.account[0]')) ?? '';
    expect(logout).not.toContain('tone=');
    expect(logout).toMatch(/\baction\b/);
    expect(src).not.toMatch(/colors\.destructive|tone: 'destructive'/);
  });
  it('프로필은 카드 없이 아바타 + 이름 19/600 + 학과·학년 회색, 이름이 없으면 작은 아바타', () => {
    const profile = src.slice(src.indexOf('profile: ('), src.indexOf('usage: <UsageCard />'));
    expect(profile).not.toContain('<Card');
    expect(profile).toContain('variant="bodyStrong"');
    expect(profile).toMatch(/view\.named \? 52 : 42/);
  });
  it('체험 계정은 시안의 체험 문구', () => {
    expect(src).toContain('note={DEMO_NOTE}');
  });
});

describe('설정 화면 문구와 끝 여백(D-253)', () => {
  it('연결과 보안 묶음은 읽기만 한다고 말하지 않는다(승인 카드로 제출도 한다)', () => {
    expect(src).not.toContain('읽기만');
    // D-257: 설정 안 Section은 공용 Group이 됐다
    expect(src).toContain('<Group label="연결과 보안">');
  });
  it('맨 아래 문의하기가 탭 바에 가리지 않게 탭 바 높이만큼 끝 여백을 둔다', () => {
    expect(src).toContain('paddingBottom: TAB_BAR_CLEARANCE + 4');
  });
});

describe('설정 연결된 계정 줄(D-616)', () => {
  it('연결된 계정 줄이 SiteStack·accountsRowView·읽기 전용 조회만 쓰고 /settings/vault로 이동한다', () => {
    expect(src).toContain('accountsRowView(');
    expect(src).toContain('<SiteStack sites={view.siteKeys} />');
    expect(src).toContain('label={R.connect[1].label}');
    expect(src).toContain("router.push('/settings/vault')");
    expect(src).toContain('getStoppedAt');
    expect(src).toContain('getIdHints');
    expect(src).toContain('colors.chgFg');
    expect(src).toContain('colors.chkFg');
    // 비밀·키·Face ID를 건드리는 메서드는 호출하지 않는다.
    for (const forbidden of [
      'ensureMasterKey',
      'restoreMasterKey',
      'addLogin',
      'connectLogin',
      'changePassword',
      'regrant',
      'rotateRecoveryCode',
    ]) {
      expect(src).not.toContain(forbidden);
    }
  });

  it('QA 장면 모듈은 EXPO_PUBLIC_QA === "1" 정적 분기로만 require하고 일반 번들에 섞이지 않는다', () => {
    expect(src).toMatch(
      /process\.env\.EXPO_PUBLIC_QA === '1'[\s\S]*require\(['"]\.\/qaSettingsScene['"]\)/,
    );
    expect(src).not.toMatch(/^import\s+(?!type\b)[^\n]*from\s+['"]\.\/qaSettingsScene['"]/m);
    const qaSrc = readFileSync(at('./qaSettingsScene.ts'), 'utf8');
    expect(qaSrc).not.toMatch(/features\/vault|\.\.\/vault/);
  });

  it('-qaAccountsRow launch arg 5개 장면을 읽고 알 수 없는 값은 null을 돌려준다', () => {
    const args = (m: Record<string, unknown>) => (k: string) => m[k];
    expect(QA_ACCOUNTS_ROW_SCENES).toEqual(['empty', 'ok', 'password', 'check', 'stopped']);
    for (const scene of QA_ACCOUNTS_ROW_SCENES) {
      expect(readQaAccountsRow(args({ qaAccountsRow: scene }))).toBe(scene);
    }
    expect(readQaAccountsRow(args({}))).toBeNull();
    expect(readQaAccountsRow(args({ qaAccountsRow: '' }))).toBeNull();
    expect(readQaAccountsRow(args({ qaAccountsRow: 'unknown' }))).toBeNull();
    expect(readQaAccountsRow(args({ qaAccountsRow: 1 }))).toBeNull();
    expect(readQaSettingsScroll(args({ qaSettingsScroll: '1' }))).toBe(true);
    expect(readQaSettingsScroll(args({ qaSettingsScroll: '0' }))).toBe(false);
    // D-617: SE에서 연결된 계정 줄이 탭 막대에 가려 -qaSettingsScrollY <pt>로 그만큼만 내린다.
    expect(readQaSettingsScrollY(args({ qaSettingsScrollY: '220' }))).toBe(220);
    expect(readQaSettingsScrollY(args({ qaSettingsScrollY: 220 }))).toBe(220);
    expect(readQaSettingsScrollY(args({}))).toBe(0);
    expect(readQaSettingsScrollY(args({ qaSettingsScrollY: '-5' }))).toBe(0);
    expect(readQaSettingsScrollY(args({ qaSettingsScrollY: 'abc' }))).toBe(0);
  });

  it('각 QA 장면의 가짜 항목이 accountsRowView에서 시안 문구·톤·아이콘 개수로 계산된다', () => {
    const viewOf = (scene: (typeof QA_ACCOUNTS_ROW_SCENES)[number]) => {
      const data = qaAccountsRowInput(scene);
      return accountsRowView(data.items, {
        hints: data.hints,
        stoppedAt: data.stoppedAt,
        nowMs: data.nowMs,
      });
    };

    expect(viewOf('empty')).toEqual({
      text: '학교 계정 연결하기',
      tone: 'secondary',
      siteKeys: [],
    });
    expect(viewOf('ok')).toEqual({
      text: '3개 연결됨',
      tone: 'secondary',
      siteKeys: ['hanyang', 'naver', 'google'],
    });
    expect(viewOf('password')).toEqual({
      text: '네이버 비밀번호 확인이 필요해요',
      tone: 'changed',
      siteKeys: ['hanyang', 'naver', 'google'],
    });
    expect(viewOf('check')).toEqual({
      text: '구글 자동 로그인을 다시 켜 주세요',
      tone: 'check',
      siteKeys: ['hanyang', 'naver', 'google'],
    });
    expect(viewOf('stopped')).toEqual({
      text: '자동 로그인 멈춤',
      tone: 'secondary',
      siteKeys: ['hanyang', 'naver', 'google'],
    });
  });
});

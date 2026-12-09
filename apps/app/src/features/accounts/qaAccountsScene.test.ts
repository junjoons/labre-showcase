import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { ConnectedDetail, ConnectDetail } from './accountDetailModel';
import {
  QA_ACCOUNTS_SCENES,
  QA_ADDRESS_SCENES,
  QA_DETAIL_SCENES,
  QA_LIST_SCENES,
  QA_SHEET_SCENES,
  QA_SITES_SCENES,
  qaAccountsSceneData,
  readQaAccountsScene,
} from './qaAccountsScene';

const args = (m: Record<string, unknown>) => (k: string) => m[k];
const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');

describe('QA 계정 목록·상세·사이트·주소·시트 장면 열거·읽기(D-612·D-613·D-614·D-615)', () => {
  it('목록 7개·상세 6개·사이트 2개·주소 4개·시트 6개 총 25개 장면 이름을 모두 열거하고 그대로 읽는다', () => {
    expect(QA_LIST_SCENES).toEqual([
      'list-empty',
      'list-empty-keyboard',
      'list-saving',
      'list-one',
      'list-four',
      'list-stopped',
      'list-recovery-missing',
    ]);
    expect(QA_DETAIL_SCENES).toEqual([
      'detail-school',
      'detail-site-form',
      'detail-locked',
      'detail-off',
      'detail-check',
      'detail-custom',
    ]);
    expect(QA_SITES_SCENES).toEqual(['sites', 'sites-search']);
    expect(QA_ADDRESS_SCENES).toEqual([
      'address-empty',
      'address-preview',
      'address-listed',
      'address-http',
    ]);
    expect(QA_SHEET_SCENES).toEqual([
      'sheet-recovery',
      'sheet-password',
      'sheet-stop',
      'sheet-delete',
      'sheet-restore',
      'sheet-restore-lost',
    ]);
    expect(QA_ACCOUNTS_SCENES).toEqual([
      'list-empty',
      'list-empty-keyboard',
      'list-saving',
      'list-one',
      'list-four',
      'list-stopped',
      'list-recovery-missing',
      'detail-school',
      'detail-site-form',
      'detail-locked',
      'detail-off',
      'detail-check',
      'detail-custom',
      'sites',
      'sites-search',
      'address-empty',
      'address-preview',
      'address-listed',
      'address-http',
      'sheet-recovery',
      'sheet-password',
      'sheet-stop',
      'sheet-delete',
      'sheet-restore',
      'sheet-restore-lost',
    ]);
    for (const scene of QA_ACCOUNTS_SCENES) {
      expect(readQaAccountsScene(args({ qaAccounts: scene }))).toBe(scene);
    }
  });

  it('없거나 알 수 없는 값·문자열이 아닌 값은 null을 돌려준다', () => {
    expect(readQaAccountsScene(args({}))).toBeNull();
    expect(readQaAccountsScene(args({ qaAccounts: '' }))).toBeNull();
    expect(readQaAccountsScene(args({ qaAccounts: 'unknown' }))).toBeNull();
    expect(readQaAccountsScene(args({ qaAccounts: 1 }))).toBeNull();
    expect(readQaAccountsScene(args({ qaAccounts: null }))).toBeNull();
  });
});

describe('장면별 가짜 목록 데이터', () => {
  it('list-empty: 빈 상태, 초점·저장 아님', () => {
    const d = qaAccountsSceneData('list-empty');
    expect(d.view.empty).toBe(true);
    expect(d.saving).toBe(false);
    expect(d.autoFocusPassword).toBe(false);
    expect(d.toast).toBeUndefined();
  });

  it('list-empty-keyboard: 빈 상태에서 비밀번호 칸만 초점', () => {
    const d = qaAccountsSceneData('list-empty-keyboard');
    expect(d.view.empty).toBe(true);
    expect(d.saving).toBe(false);
    expect(d.autoFocusPassword).toBe(true);
  });

  it('list-saving: 빈 상태에서 연결하기가 넣는 중', () => {
    const d = qaAccountsSceneData('list-saving');
    expect(d.view.empty).toBe(true);
    expect(d.saving).toBe(true);
    expect(d.valid).toBe(true);
  });

  it('list-one: 학교만 연결 + 완료 토스트 + 보안 구역 + 멈추기 표시', () => {
    const d = qaAccountsSceneData('list-one');
    expect(d.view.empty).toBe(false);
    expect(d.view.schoolRows).toHaveLength(1);
    expect(d.view.schoolRows[0]!.tag).toEqual({ label: '연결됨', tone: 'accent' });
    expect(d.view.siteRows).toHaveLength(0);
    expect(d.view.showStopAll).toBe(true);
    expect(d.toast).toBe('한양대 계정을 연결했어요');
  });

  it('list-four: 학교 연결됨 + 네이버 비밀번호 확인 + 확인 필요 다시 켜기 + 매번 확인 = 4개', () => {
    const d = qaAccountsSceneData('list-four');
    expect(d.view.count).toBe(4);
    expect(d.view.schoolRows).toHaveLength(1);
    expect(d.view.schoolRows[0]!.status).toBe('ok');
    expect(d.view.siteRows).toHaveLength(3);
    expect(d.view.siteRows.map((r) => r.status)).toEqual(['password', 'check', 'each']);
    expect(d.view.siteRows[0]!.siteKey).toBe('naver');
    expect(d.view.siteRows[1]!.action).toEqual({ kind: 'reenable', label: '다시 켜기' });
    expect(d.view.siteRows[2]!.tag).toEqual({ label: '매번 확인', tone: 'fill' });
    expect(d.view.summary.emphasis?.tone).toBe('changed');
  });

  it('list-stopped: 전부 매번 확인 + 멈춤 띠 + 모두 멈추기 숨김', () => {
    const d = qaAccountsSceneData('list-stopped');
    expect(d.view.empty).toBe(false);
    expect(d.view.stoppedBand).not.toBeNull();
    expect(d.view.stoppedBand?.action).toBe('모두 다시 켜기');
    expect(d.view.showStopAll).toBe(false);
    const all = [...d.view.schoolRows, ...d.view.siteRows];
    expect(all.length).toBeGreaterThanOrEqual(2);
    expect(all.every((r) => r.status === 'each')).toBe(true);
  });

  it('list-recovery-missing: 보안 구역 복구 코드 없음 · 만들기', () => {
    const d = qaAccountsSceneData('list-recovery-missing');
    expect(d.view.empty).toBe(false);
    expect(d.view.security.recovery.sub).toBe('복구 코드 없음 · 만들기');
  });
});

describe('장면별 가짜 상세 데이터(D-613)', () => {
  it('detail-school: 한양대 연결됨, 힌트 ja••••24, 오늘 09:12에 씀, 1월 7일까지 켜짐', () => {
    const d = qaAccountsSceneData('detail-school');
    expect(d.screen).toBe('detail');
    expect(d.siteKey).toBe('hanyang');
    expect(d.view.mode).toBe('connected');
    const v = d.view as ConnectedDetail;
    expect(v.name).toBe('한양대 계정');
    expect(v.domain).toBe('hanyang.ac.kr');
    expect(v.status).toBe('ok');
    expect(v.statusLine).toBe('연결됨 · 오늘 09:12에 썼어요');
    expect(v.idLine.value).toBe('ja••••24');
    expect(v.autoLogin.on).toBe(true);
    expect(v.autoLogin.needsReenable).toBe(false);
    expect(v.autoLogin.sub).toBe('1월 7일까지 · 앱을 열면 저절로 연장돼요');
    expect(v.examples).toHaveLength(3);
  });

  it('detail-site-form: 네이버 연결 전 폼', () => {
    const d = qaAccountsSceneData('detail-site-form');
    expect(d.screen).toBe('detail');
    expect(d.siteKey).toBe('naver');
    expect(d.view.mode).toBe('connect');
    const v = d.view as ConnectDetail;
    expect(v.name).toBe('네이버');
    expect(v.domain).toBe('naver.com');
    expect(v.loginHost).toBe('nid.naver.com에서만 써요');
    expect(v.twoFactorNote).toContain('2단계 인증');
    expect(v.examples).toHaveLength(2);
  });

  it('detail-locked: 네이버 비밀번호 확인, 보라 띠 + 맞지 않았어요', () => {
    const d = qaAccountsSceneData('detail-locked');
    expect(d.screen).toBe('detail');
    expect(d.siteKey).toBe('naver');
    expect(d.view.mode).toBe('connected');
    const v = d.view as ConnectedDetail;
    expect(v.status).toBe('password');
    expect(v.statusLine).toBeUndefined();
    expect(v.passwordBand?.title).toBe('비밀번호가 맞지 않아 멈췄어요');
    expect(v.passwordLine).toMatchObject({ value: '맞지 않았어요', tone: 'changed' });
    expect(v.idLine.value).toBe('ja••••24');
  });

  it('detail-off: 네이버 매번 확인, 스위치 꺼짐', () => {
    const d = qaAccountsSceneData('detail-off');
    expect(d.screen).toBe('detail');
    expect(d.siteKey).toBe('naver');
    expect(d.view.mode).toBe('connected');
    const v = d.view as ConnectedDetail;
    expect(v.status).toBe('each');
    expect(v.statusLine).toBe('매번 확인 · 쓸 때마다 물어봐요');
    expect(v.autoLogin.on).toBe(false);
    expect(v.autoLogin.needsReenable).toBe(false);
  });

  it('detail-check: 자동 로그인 허락이 끝남 + 다시 켜기', () => {
    const d = qaAccountsSceneData('detail-check');
    expect(d.screen).toBe('detail');
    expect(d.view.mode).toBe('connected');
    const v = d.view as ConnectedDetail;
    expect(v.status).toBe('check');
    expect(v.statusLine).toBe('자동 로그인 허락이 끝났어요');
    expect(v.autoLogin.on).toBe(true);
    expect(v.autoLogin.needsReenable).toBe(true);
    expect(v.autoLogin.sub).toBe('허락이 끝났어요 · 다시 켜면 돼요');
  });

  it('detail-custom: 직접 넣은 주소 dbpia.co.kr 연결됨, custom 아이콘, tasks·examples 없음', () => {
    const d = qaAccountsSceneData('detail-custom');
    expect(d.screen).toBe('detail');
    expect(d.siteKey).toBe('custom');
    expect(d.view.mode).toBe('connected');
    const v = d.view as ConnectedDetail;
    expect(v.name).toBe('dbpia.co.kr');
    expect(v.domain).toBe('dbpia.co.kr');
    expect(v.status).toBe('ok');
    expect(v.tasks).toBeUndefined();
    expect(v.examples).toEqual([]);
    expect(v.footer).toBe('로그인 주소 https://dbpia.co.kr · 이 주소에서만 써요');
  });
});

describe('장면별 가짜 사이트 고르기·주소로 넣기 데이터(D-614)', () => {
  it('sites: 분류 전체, 네이버·구글 목록 사이트 줄', () => {
    const d = qaAccountsSceneData('sites');
    expect(d.screen).toBe('sites');
    expect(d.category).toBe('all');
    expect(d.query).toBe('');
    expect(d.rows.map((r) => r.siteKey)).toEqual(['naver', 'google']);
  });

  it('sites-search: 검색에 nav 입력, 결과 줄 하나(네이버)', () => {
    const d = qaAccountsSceneData('sites-search');
    expect(d.screen).toBe('sites');
    expect(d.category).toBe('all');
    expect(d.query).toBe('nav');
    expect(d.rows).toHaveLength(1);
    expect(d.rows[0]!.siteKey).toBe('naver');
  });

  it('address-empty: 빈 주소 상태', () => {
    const d = qaAccountsSceneData('address-empty');
    expect(d.screen).toBe('address');
    expect(d.input).toBe('');
    expect(d.addressState).toEqual({ kind: 'empty' });
    expect(d.saving).toBe(false);
    expect(d.valid).toBe(false);
  });

  it('address-preview: dbpia.co.kr 미리보기, 경로 떼어 냄, listedSite 없음', () => {
    const d = qaAccountsSceneData('address-preview');
    expect(d.screen).toBe('address');
    expect(d.input).toBe('https://www.dbpia.co.kr/member/login?ret=%2Fpd');
    expect(d.addressState).toEqual({
      kind: 'preview',
      origin: 'https://www.dbpia.co.kr',
      displayDomain: 'dbpia.co.kr',
      trimmed: true,
    });
    expect(d.saving).toBe(false);
  });

  it('address-listed: https://nid.naver.com/path → 목록에 있는 사이트(naver)', () => {
    const d = qaAccountsSceneData('address-listed');
    expect(d.screen).toBe('address');
    expect(d.input).toBe('https://nid.naver.com/path');
    expect(d.addressState).toEqual({
      kind: 'preview',
      origin: 'https://nid.naver.com',
      displayDomain: 'nid.naver.com',
      trimmed: true,
      listedSite: 'naver',
    });
  });

  it('address-http: http://example.com → http 오류', () => {
    const d = qaAccountsSceneData('address-http');
    expect(d.screen).toBe('address');
    expect(d.input).toBe('http://example.com');
    expect(d.addressState.kind).toBe('error');
    if (d.addressState.kind === 'error') {
      expect(d.addressState.message).toContain('http');
    }
  });
});

describe('장면별 가짜 시트 데이터(D-615)', () => {
  it('sheet-recovery: 목록 화면 위에 가짜 복구 코드 시트', () => {
    const d = qaAccountsSceneData('sheet-recovery');
    expect(d.screen).toBe('sheet');
    expect(d.backdrop.screen).toBe('list');
    expect(d.backdrop.toast).toBeUndefined();
    expect(d.sheet).toEqual({
      kind: 'recovery',
      code: 'AAAA-BBBB-CCCC-DDDD-EEEE-FFFF-GGGG-HHHH',
    });
  });

  it('sheet-password: 한양대 상세 위 비밀번호 바꾸기 시트', () => {
    const d = qaAccountsSceneData('sheet-password');
    expect(d.screen).toBe('sheet');
    expect(d.backdrop.screen).toBe('detail');
    if (d.backdrop.screen === 'detail') {
      expect(d.backdrop.siteKey).toBe('hanyang');
    }
    expect(d.sheet).toEqual({
      kind: 'password',
      siteKey: 'hanyang',
      siteName: '한양대 계정',
      hint: 'ja••••24',
      saving: false,
      valid: false,
    });
  });

  it('sheet-stop: 목록 화면 위 모든 자동 로그인 멈추기 확인 시트', () => {
    const d = qaAccountsSceneData('sheet-stop');
    expect(d.screen).toBe('sheet');
    expect(d.backdrop.screen).toBe('list');
    expect(d.sheet).toEqual({ kind: 'stop', busy: false });
  });

  it('sheet-delete: 한양대 상세 위 연결 끊고 지우기 확인 시트', () => {
    const d = qaAccountsSceneData('sheet-delete');
    expect(d.screen).toBe('sheet');
    expect(d.backdrop.screen).toBe('detail');
    expect(d.sheet).toEqual({
      kind: 'delete',
      siteKey: 'hanyang',
      siteName: '한양대 계정',
      busy: false,
    });
  });

  it('sheet-restore & sheet-restore-lost: 되살리기 시트 기본·잃어버렸어요 펼침 상태', () => {
    const normal = qaAccountsSceneData('sheet-restore');
    expect(normal.screen).toBe('sheet');
    expect(normal.backdrop.screen).toBe('list');
    expect(normal.sheet).toEqual({
      kind: 'restore',
      saving: false,
      valid: false,
      lostOpen: false,
    });

    const lost = qaAccountsSceneData('sheet-restore-lost');
    expect(lost.screen).toBe('sheet');
    expect(lost.backdrop.screen).toBe('list');
    expect(lost.sheet).toEqual({
      kind: 'restore',
      saving: false,
      valid: false,
      lostOpen: true,
    });
  });
});

describe('일반 번들 분리와 보안 경계', () => {
  it('route vault.tsx는 EXPO_PUBLIC_QA === "1" 정적 분기로만 QA 장면과 호스트를 require한다', () => {
    const src = read('../../app/(tabs)/settings/vault.tsx');
    expect(src).toMatch(
      /process\.env\.EXPO_PUBLIC_QA === '1'[\s\S]*require\(['"]\.\.\/\.\.\/\.\.\/features\/accounts\/qaAccountsScene['"]\)/,
    );
    expect(src).toMatch(
      /process\.env\.EXPO_PUBLIC_QA === '1'[\s\S]*require\(['"]\.\.\/\.\.\/\.\.\/features\/accounts\/AccountsQaHost['"]\)/,
    );
    // 런타임 정적 import로 QA 모듈을 끌어오지 않아야 한다(type import만 허용).
    expect(src).not.toMatch(/^import\s+(?!type\b)[^\n]*from\s+['"][^\n]*qaAccountsScene['"]/m);
    expect(src).not.toMatch(/^import\s+(?!type\b)[^\n]*from\s+['"][^\n]*AccountsQaHost['"]/m);
    expect(src).toContain('<AccountsListContainer />');
  });

  it('QA 파일은 vault 서비스를 부르지 않고 takeRef 값을 꺼내지 않는다', () => {
    for (const file of ['./qaAccountsScene.ts', './AccountsQaHost.tsx']) {
      const src = read(file);
      expect(src).not.toMatch(/features\/vault|\.\.\/vault/);
      expect(src).not.toMatch(/takeRef\.current\s*\(/);
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }
  });
});

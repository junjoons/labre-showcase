import { describe, expect, it } from 'vitest';
import * as model from './model';
import {
  SETTINGS_GROUP_ORDER,
  SETTINGS_ROWS,
  DEMO_NOTE,
  accountsRowView,
  aiShareNote,
  memoryHint,
  routinesHint,
  profileView,
  settingsConnectMode,
  lmsSyncRow,
  themeAt,
  themeIndex,
  vaultHint,
} from './model';
import type { VaultItemRecord } from '../../../data/vault';

describe('설정 모델', () => {
  it('화면 세그먼트 인덱스와 모드가 서로 변환된다', () => {
    expect(themeAt(themeIndex('dark'))).toBe('dark');
    expect(themeAt(0)).toBe('auto');
    expect(themeAt(9)).toBe('auto');
  });
  it('연결된 데이터는 실제 동기화 시각 한 줄', () => {
    expect(lmsSyncRow('오늘 06:00')).toEqual({
      name: 'HY-ON LMS',
      value: '마지막 동기화 오늘 06:00',
    });
    expect(lmsSyncRow(null).value).toBe('아직 동기화 전');
    expect(lmsSyncRow(undefined).value).toBe('');
  });
  it('D-250: 실제 동작이 없던 구독 문구·조용한 시간·관심 항목 상수는 없다', () => {
    expect(Object.keys(model)).not.toContain('subscriptionLine');
    expect(Object.keys(model)).not.toContain('QUIET_HOURS');
    expect(Object.keys(model)).not.toContain('INTERESTS');
  });
  it('프로필 표시: 이름·학과·학년 조합', () => {
    expect(profileView({ name: '김한양', department: '융합전자공학부', grade: 1 })).toEqual({
      name: '김한양',
      initial: '김',
      line: '융합전자공학부 · 1학년',
      named: true,
    });
    // 실학생 profiles 행: 학과·학년을 모르면 null이고 대체값('1학년')을 만들지 않는다
    expect(profileView({ name: '', department: null, grade: null })).toEqual({
      name: '학생',
      initial: '학',
      line: '',
      named: false,
    });
    expect(profileView({ name: '', department: null, grade: 2 }).line).toBe('2학년');
    expect(profileView({ name: '', department: '전자공학부', grade: null }).line).toBe(
      '전자공학부',
    );
    expect(profileView({ name: '', department: '전자공학부', grade: 0 }).line).toBe('전자공학부');
    expect(profileView({ name: '', department: '', grade: 0 }).line).toBe('');
    expect(profileView(null)).toEqual({ name: '', initial: '', line: '', named: true });
    expect(profileView({ name: '  ', department: null, grade: null }).named).toBe(false);
  });
  it('묶음 순서(D-259 시안): 프로필 > 오늘 사용량 > 연결과 보안 > 알림과 기억 > 화면 > 데이터 > 테스트 > 계정', () => {
    expect([...SETTINGS_GROUP_ORDER]).toEqual([
      'profile',
      'usage',
      'connect',
      'notifyMemory',
      'display',
      'data',
      'tester',
      'account',
    ]);
  });
  it('묶음마다 지금 동작하는 줄만, 줄마다 선 아이콘', () => {
    expect(SETTINGS_ROWS).toEqual({
      connect: [
        { label: 'HY-ON LMS', icon: 'book-open' },
        { label: '연결된 계정', icon: 'lock' },
      ],
      demo: [{ label: '체험 자료로 보는 중', icon: 'info' }],
      notifyMemory: [
        { label: '알림 루틴', icon: 'bell' },
        { label: 'Labre가 기억하는 것', icon: 'sparkles' },
      ],
      display: [{ label: '테마', icon: 'contrast' }],
      data: [{ label: 'AI 데이터 공유', icon: 'cloud' }],
      tester: [
        { label: '의견 보내기', icon: 'message-square' },
        { label: '테스트 안내 다시 보기', icon: 'info' },
      ],
      account: [
        { label: '로그아웃', icon: 'log-out' },
        { label: '내 데이터 모두 삭제', icon: 'trash' },
      ],
    });
  });
  it('체험 묶음 설명은 시안 문구', () => {
    expect(DEMO_NOTE).toBe('학교 연결과 금고는 쓰지 않아요.');
  });
  it('AI 데이터 공유 설명은 켜짐·꺼짐에 따라 바뀐다', () => {
    expect(aiShareNote(true)).toBe(
      '켜 두면 대화와 작업은 Anthropic(Claude)이, 웹 페이지 조작은 클라우드 브라우저(Kernel, 미국)가 처리해요.',
    );
    expect(aiShareNote(false)).toBe('꺼져 있어요. Labre가 새 작업을 보내지 않아요.');
  });
  it('D-250: 관심 항목·행동 허용 범위·구독 묶음은 없다(사용량은 D-252에서 실제 숫자로 다시 둔다)', () => {
    for (const g of ['interests', 'permissions', 'subscription', 'erase'])
      expect(SETTINGS_GROUP_ORDER as readonly string[]).not.toContain(g);
  });
  it('행 보조 문구는 수를 알 때만(없으면 숨김)', () => {
    expect(memoryHint(6)).toBe('6개');
    expect(memoryHint(0)).toBe('없음');
    expect(memoryHint(null)).toBeUndefined();
    expect(routinesHint(2)).toBe('켜짐 2개');
    expect(routinesHint(null)).toBeUndefined();
  });
  it('체험 계정이면 학교 연결·금고 줄을 숨긴다', () => {
    expect(settingsConnectMode({ demo: true })).toBe('demo');
    expect(settingsConnectMode({ demo: false })).toBe('school');
    expect(settingsConnectMode({})).toBe('school');
    expect(settingsConnectMode(null)).toBe('school');
  });
});

describe('금고 행 보조 문구 (D-263)', () => {
  const rec = (origins: string[], policy: 'auto' | 'ask'): VaultItemRecord => ({
    id: 'i',
    label: 'x',
    origins,
    policy,
    ciphertext: new Uint8Array(),
    wrappedIk: new Uint8Array(),
    generation: 1,
    locked: false,
  });
  it('목록을 모르면 지금처럼 보조 문구가 없다', () => {
    expect(vaultHint(null)).toBeUndefined();
  });
  it('올바른 한양대 계정이 있으면 연결됨', () => {
    expect(vaultHint([rec(['https://api.hanyang.ac.kr'], 'auto')])).toBe('연결됨');
  });
  it('없거나 잘못 넣었으면 학교 계정 넣기', () => {
    expect(vaultHint([])).toBe('학교 계정 넣기');
    expect(vaultHint([rec(['https://lms.hanyang.ac.kr'], 'auto')])).toBe('학교 계정 넣기');
    expect(vaultHint([rec(['https://api.hanyang.ac.kr'], 'ask')])).toBe('학교 계정 넣기');
  });
});

describe('연결된 계정 행 표시 (accountsRowView, D-616)', () => {
  const NOW = Date.parse('2026-12-08T05:30:00Z');
  const FUTURE = '2027-01-07T05:30:00Z';
  const HY = 'https://api.hanyang.ac.kr';
  const NAVER = 'https://nid.naver.com';
  const GOOGLE = 'https://accounts.google.com';

  const rec = (
    id: string,
    origin: string,
    over: Partial<VaultItemRecord> = {},
  ): VaultItemRecord => ({
    id,
    label: id,
    origins: [origin],
    policy: 'auto',
    ciphertext: new Uint8Array(),
    wrappedIk: new Uint8Array(),
    generation: 1,
    grantExpiresAt: FUTURE,
    locked: false,
    ...over,
  });

  it('목록을 못 읽었거나 금고에 안 묶이면(null) 보조 글과 아이콘이 없다', () => {
    expect(accountsRowView(null, { hints: {}, stoppedAt: null, nowMs: NOW })).toEqual({
      text: undefined,
      tone: 'secondary',
      siteKeys: [],
    });
  });

  it('항목 0개면 학교 계정 연결하기, 아이콘 없음', () => {
    expect(accountsRowView([], { hints: {}, stoppedAt: null, nowMs: NOW })).toEqual({
      text: '학교 계정 연결하기',
      tone: 'secondary',
      siteKeys: [],
    });
  });

  it('정상 연결이면 개수와 아이콘 목록을 돌려준다', () => {
    const items = [rec('h', HY), rec('n', NAVER), rec('g', GOOGLE)];
    expect(
      accountsRowView(items, { hints: { h: 'ja••••24' }, stoppedAt: null, nowMs: NOW }),
    ).toEqual({
      text: '3개 연결됨',
      tone: 'secondary',
      siteKeys: ['hanyang', 'naver', 'google'],
    });
  });

  it('password 상태는 보라색 톤(changed)으로 가장 먼저 보여 준다', () => {
    const items = [
      rec('h', HY),
      rec('n', NAVER, { locked: true }),
      rec('g', GOOGLE, { grantExpiresAt: undefined }),
    ];
    expect(accountsRowView(items, { hints: {}, stoppedAt: null, nowMs: NOW })).toEqual({
      text: '네이버 비밀번호 확인이 필요해요',
      tone: 'changed',
      siteKeys: ['hanyang', 'naver', 'google'],
    });
  });

  it('check 상태는 확인 톤(check)으로 보여 준다', () => {
    const items = [rec('h', HY), rec('n', NAVER), rec('g', GOOGLE, { grantExpiresAt: undefined })];
    expect(accountsRowView(items, { hints: {}, stoppedAt: null, nowMs: NOW })).toEqual({
      text: '구글 자동 로그인을 다시 켜 주세요',
      tone: 'check',
      siteKeys: ['hanyang', 'naver', 'google'],
    });
  });

  it('모두 멈춤 상태면 자동 로그인 멈춤을 보여 준다', () => {
    const items = [
      rec('h', HY, { policy: 'ask', grantExpiresAt: undefined }),
      rec('n', NAVER, { policy: 'ask', grantExpiresAt: undefined }),
    ];
    expect(
      accountsRowView(items, { hints: {}, stoppedAt: '2026-12-08T00:05:00Z', nowMs: NOW }),
    ).toEqual({
      text: '자동 로그인 멈춤',
      tone: 'secondary',
      siteKeys: ['hanyang', 'naver'],
    });
  });

  it('아이콘 키는 입력 순서대로 최대 4개까지만 돌려준다', () => {
    const items = [
      rec('n', NAVER),
      rec('c', 'https://portal.example.kr'),
      rec('h', HY),
      rec('g', GOOGLE),
      rec('h2', HY),
    ];
    expect(accountsRowView(items, { nowMs: NOW }).siteKeys).toEqual([
      'naver',
      'custom',
      'hanyang',
      'google',
    ]);
  });
});

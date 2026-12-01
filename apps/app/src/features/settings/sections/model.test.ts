import { describe, expect, it } from 'vitest';
import * as model from './model';
import {
  SETTINGS_GROUP_ORDER,
  SETTINGS_ROWS,
  DEMO_NOTE,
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
        { label: '금고', icon: 'lock' },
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

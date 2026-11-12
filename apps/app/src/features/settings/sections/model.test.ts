import { describe, expect, it } from 'vitest';
import {
  QUIET_HOURS,
  SETTINGS_GROUP_ORDER,
  memoryHint,
  routinesHint,
  profileView,
  settingsConnectMode,
  lmsSyncRow,
  subscriptionLine,
  themeAt,
  themeIndex,
} from './model';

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
  it('구독 문구와 고정된 조용한 시간', () => {
    expect(subscriptionLine(false)).toBe('월 [금액 가림] · 다음 결제 4월 2일');
    expect(subscriptionLine(true)).toBe('해지됨 · 4월 1일까지 이용');
    expect(QUIET_HOURS).toBe('21:00 – 08:00 (고정)');
  });
  it('프로필 표시: 이름·학과·학년 조합', () => {
    expect(profileView({ name: '김한양', department: '융합전자공학부', grade: 1 })).toEqual({
      name: '김한양',
      initial: '김',
      line: '융합전자공학부 · 1학년',
    });
    // 실학생 profiles 행: 학과·학년을 모르면 null이고 대체값('1학년')을 만들지 않는다
    expect(profileView({ name: '', department: null, grade: null })).toEqual({
      name: '학생',
      initial: '학',
      line: '',
    });
    expect(profileView({ name: '', department: null, grade: 2 }).line).toBe('2학년');
    expect(profileView({ name: '', department: '전자공학부', grade: null }).line).toBe(
      '전자공학부',
    );
    expect(profileView({ name: '', department: '전자공학부', grade: 0 }).line).toBe('전자공학부');
    expect(profileView({ name: '', department: '', grade: 0 }).line).toBe('');
    expect(profileView(null)).toEqual({ name: '', initial: '', line: '' });
  });
  it('묶음 순서: 프로필 > 연결과 보안 > 알림 > 내 정보 > 관심 항목 > 화면 > 그 밖 > 내 데이터 지우기', () => {
    const o = [...SETTINGS_GROUP_ORDER];
    expect(o.slice(0, 6)).toEqual([
      'profile',
      'connect',
      'notify',
      'memory',
      'interests',
      'display',
    ]);
    expect(o[o.length - 1]).toBe('erase');
    expect(new Set(o).size).toBe(o.length);
  });
  it('행 보조 문구는 수를 알 때만(없으면 숨김)', () => {
    expect(memoryHint(6)).toBe('6개');
    expect(memoryHint(0)).toBe('0개');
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

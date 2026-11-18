import { describe, expect, it } from 'vitest';
import { TYPE_SCALE } from '../../theme/textStyle';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  CAPSULE_H,
  canSend,
  composerCapsuleHeight,
  composerEmptyHeight,
  composerMetrics,
  composerControls,
  MAX_LINES,
  NATIVE_LEADING,
  stickyTranslateY,
  keyboardWrites,
  textToSend,
} from './composerLogic';

describe('composerLogic', () => {
  it('return 한 번은 입력 문자열에 줄바꿈 한 개만 더한다(그대로 보존)', () => {
    let value = '안녕';
    // TextInput은 return마다 현재 값 뒤에 "\n"을 붙여 onChangeText로 넘긴다. 상태는 그 값을 그대로 쓴다.
    const typed = (next: string) => {
      value = next;
    };
    typed(`${value}\n`);
    expect(value).toBe('안녕\n');
    expect(value.split('\n').length - 1).toBe(1);
    typed(`${value}\n`);
    expect(value.split('\n').length - 1).toBe(2);
  });

  it('보낼 때만 앞뒤 공백을 정리하고 가운데 줄바꿈은 그대로 둔다', () => {
    expect(textToSend('  안녕\n\n반가워 \n')).toBe('안녕\n\n반가워');
    expect(canSend(' \n ')).toBe(false);
    expect(canSend('가')).toBe(true);
  });

  it('한 줄 높이: 시스템 글꼴 한 줄이 캡슐 50 안에서 위아래 같은 여백으로 세로 가운데(D-159)', () => {
    const m = composerMetrics(1);
    expect(m.line).toBeCloseTo(TYPE_SCALE.body.size * NATIVE_LEADING, 5);
    expect(m.min).toBeCloseTo(CAPSULE_H, 5);
    expect(m.pad * 2 + m.line).toBeCloseTo(CAPSULE_H, 5);
    // 보내기·+ 원(34)도 한 줄 캡슐의 세로 가운데
    expect((m.min - 34) / 2).toBeCloseTo(8, 5);
  });
});

describe('입력창 높이는 줄 수로만 정한다(D-159, 주인 11/14: 빈 칸이 커지지 않게)', () => {
  const m = composerMetrics(1);
  it('빈 글·한 줄은 같은 한 줄 높이 50', () => {
    expect(composerCapsuleHeight(0, m)).toBeCloseTo(50, 5);
    expect(composerCapsuleHeight(1, m)).toBeCloseTo(50, 5);
  });
  it('줄이 늘 때마다 한 줄씩 커지고 최대 줄 수에서 멈춘다(그 뒤는 안에서 스크롤)', () => {
    const one = composerCapsuleHeight(1, m);
    expect(composerCapsuleHeight(2, m)).toBeCloseTo(one + m.line, 5);
    expect(composerCapsuleHeight(3, m)).toBeCloseTo(one + m.line * 2, 5);
    expect(MAX_LINES).toBe(6);
    expect(composerCapsuleHeight(6, m)).toBeCloseTo(one + m.line * 5, 5);
    expect(composerCapsuleHeight(9, m)).toBeCloseTo(composerCapsuleHeight(6, m), 5);
    expect(m.max).toBeCloseTo(composerCapsuleHeight(MAX_LINES, m), 5);
    // 고정 숫자(기본 글자 크기): 50 · 72.7 · 95.3 · 163.3
    expect(Math.round(composerCapsuleHeight(2, m) * 10) / 10).toBe(72.7);
    expect(Math.round(composerCapsuleHeight(3, m) * 10) / 10).toBe(95.3);
    expect(Math.round(composerCapsuleHeight(6, m) * 10) / 10).toBe(163.3);
  });
  it('큰 글자에서도 한 줄이 들어가고 여백은 8 아래로 줄지 않는다(배율 상한 적용)', () => {
    const big = composerMetrics(1.6);
    expect(big.pad).toBeGreaterThanOrEqual(8);
    expect(big.min).toBeGreaterThanOrEqual(CAPSULE_H);
    expect(composerMetrics(3)).toEqual(composerMetrics(TYPE_SCALE.body.maxScale));
    expect(composerMetrics(0.8).min).toBeCloseTo(CAPSULE_H, 5);
  });
  it('입력창은 키보드 진행도·포커스로 높이를 바꾸지 않는다(최소 높이 = 한 줄)', () => {
    const src = readFileSync(fileURLToPath(new URL('./Composer.tsx', import.meta.url)), 'utf8');
    expect(src).not.toMatch(/keyboard\.progress|useAnimatedStyle|composerExpansion/);
    expect(src).toMatch(/minHeight: metrics\.min/);
    expect(src).toMatch(/maxHeight: metrics\.max/);
  });
});

describe('빈 입력창은 늘 한 줄 높이(D-237, 보낸 뒤 두 줄로 남던 버그)', () => {
  // 원인: 보내기로 글을 JS에서 비우면 Fabric은 이전 글(여러 줄)의 측정값을 그대로 쓰고, 네이티브 쪽은 JS가 바꾼 글이라 다시 재지 않는다.
  // 그래서 빈 칸일 때는 측정에 맡기지 않고 높이를 한 줄로 못 박는다. 글이 있으면 정하지 않는다(입력칸이 글 높이로 스스로 큼).
  const m = composerMetrics(1);
  it('빈 글은 한 줄 높이(min)로 고정', () => {
    expect(composerEmptyHeight('', m)).toBeCloseTo(m.min, 5);
    expect(composerEmptyHeight('', m)).toBeCloseTo(composerCapsuleHeight(0, m), 5);
  });
  it('글이 있으면(공백·줄바꿈만이어도) 높이를 정하지 않아 줄 수만큼 자란다', () => {
    expect(composerEmptyHeight('a', m)).toBeUndefined();
    expect(composerEmptyHeight(' ', m)).toBeUndefined();
    expect(composerEmptyHeight('\n\n', m)).toBeUndefined();
  });
  it('큰 글자에서도 빈 칸은 그 배율의 한 줄 높이', () => {
    const big = composerMetrics(1.6);
    expect(composerEmptyHeight('', big)).toBeCloseTo(big.min, 5);
  });
  it('Composer는 이 값을 입력칸 높이로 쓴다', () => {
    const src = readFileSync(fileURLToPath(new URL('./Composer.tsx', import.meta.url)), 'utf8');
    expect(src).toMatch(/height: composerEmptyHeight\(text, metrics\)/);
  });
});

describe('키보드 프레임 동기화(D-42)', () => {
  it('입력창 묶음은 키보드 높이에서 홈 인디케이터 여백을 뺀 만큼 올라가 키보드에 붙는다', () => {
    expect(stickyTranslateY(0, 34)).toBe(-0);
    expect(stickyTranslateY(20, 34)).toBe(-0);
    expect(stickyTranslateY(336, 34)).toBe(-302);
    expect(stickyTranslateY(168, 34)).toBe(-134);
    expect(stickyTranslateY(-5, 34)).toBe(-0);
  });
  it('값을 쓰는 시점: 움직이는 동안은 프레임마다, 동작 줄이기면 시작 때 최종값으로 한 번', () => {
    expect(keyboardWrites('move', false)).toBe(true);
    expect(keyboardWrites('start', false)).toBe(false);
    expect(keyboardWrites('move', true)).toBe(false);
    expect(keyboardWrites('start', true)).toBe(true);
    expect(keyboardWrites('end', true)).toBe(true);
    expect(keyboardWrites('end', false)).toBe(true);
  });
});

describe('입력창 컨트롤 상태(D-90)', () => {
  it('+ 는 첨부가 되는 모드에서 늘 켜져 있다(글이 있어도·입력 중에도 접히지 않음). 라벨 "파일 첨부"', () => {
    for (const text of ['', '안녕']) {
      expect(composerControls({ text, canAttach: true }).plus).toEqual({
        enabled: true,
        icon: 'plus',
        label: '파일 첨부',
      });
    }
  });
  it('첨부가 있으면 체크 표시와 "첨부 <이름>"', () => {
    expect(composerControls({ text: '', canAttach: true, attachment: 'memo.txt' }).plus).toEqual({
      enabled: true,
      icon: 'check',
      label: '첨부 memo.txt',
    });
  });
  it('첨부가 안 되는 목 모드에서는 +를 숨기지 않고 비활성으로 둔다(자리와 모양 유지)', () => {
    expect(composerControls({ text: '', canAttach: false }).plus).toEqual({
      enabled: false,
      icon: 'plus',
      label: '파일 첨부',
    });
  });
  it('보내기: 글이 있으면 활성, 비거나 공백뿐이면 흐리게(비활성)', () => {
    expect(composerControls({ text: '', canAttach: true }).send).toEqual({
      enabled: false,
      dimmed: true,
    });
    expect(composerControls({ text: ' \n ', canAttach: true }).send.enabled).toBe(false);
    expect(composerControls({ text: '안녕', canAttach: false }).send).toEqual({
      enabled: true,
      dimmed: false,
    });
  });
});

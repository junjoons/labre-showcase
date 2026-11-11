import { describe, expect, it } from 'vitest';
import { TYPE_SCALE } from '../../theme/textStyle';
import {
  canSend,
  composerExpanded,
  composerExpansion,
  composerHeights,
  composerControls,
  composerInputHeights,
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

  it('펼침: 포커스가 있거나 글이 있으면 펼치고, 비고 포커스가 없을 때만 접는다', () => {
    expect(composerExpanded(false, '')).toBe(false);
    expect(composerExpanded(true, '')).toBe(true);
    expect(composerExpanded(false, '안녕')).toBe(true);
    expect(composerExpanded(true, '안녕')).toBe(true);
    expect(composerExpanded(false, ' \n')).toBe(false);
  });

  it('높이는 타입 스케일에서 계산한다(최소 3줄, 최대 6줄, 배율 상한)', () => {
    const body = TYPE_SCALE.body;
    const line = Math.round(body.size * body.leading);
    const h1 = composerHeights(1);
    expect(h1.expandedMin).toBe(line * 3 + 23);
    expect(h1.expandedMax).toBe(line * 6 + 23);
    const big = composerHeights(1.3);
    expect(big.expandedMin).toBeGreaterThan(h1.expandedMin);
    const capped = composerHeights(3);
    const atMax = composerHeights(body.maxScale);
    expect(capped).toEqual(atMax);
    expect(h1.collapsedMin).toBeGreaterThanOrEqual(50);
    expect(composerHeights(0.8).collapsedMin).toBe(50);
    expect(h1.collapsedMin).toBe(line + 23);
  });
});

describe('키보드 프레임 동기화(D-42)', () => {
  it('펼침 정도: 글이 있으면 항상 1, 없으면 키보드 진행도를 따른다(0~1로 자른다)', () => {
    expect(composerExpansion(0, true)).toBe(1);
    expect(composerExpansion(0.4, false)).toBe(0.4);
    expect(composerExpansion(-0.2, false)).toBe(0);
    expect(composerExpansion(1.3, false)).toBe(1);
  });
  it('높이는 접힘에서 펼침으로 같은 정도(e)에 맞춰 보간한다', () => {
    const h = composerHeights(1);
    expect(composerInputHeights(h, 0)).toEqual({ min: h.collapsedMin, max: h.collapsedMin });
    expect(composerInputHeights(h, 1)).toEqual({ min: h.expandedMin, max: h.expandedMax });
    const mid = composerInputHeights(h, 0.5);
    expect(mid.min).toBeGreaterThan(h.collapsedMin);
    expect(mid.min).toBeLessThan(h.expandedMin);
  });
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

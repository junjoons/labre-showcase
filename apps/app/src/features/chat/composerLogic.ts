import { TYPE_SCALE } from '../../theme/textStyle';

// 입력 문자열은 그대로 보존한다. 줄바꿈을 바꾸거나 다듬으면 return 한 번에 줄이 두 번 그려지는 깜빡임이 생긴다.
// 앞뒤 공백 정리는 보낼 때만 한다.
export function textToSend(text: string): string {
  return text.trim();
}

export function canSend(text: string): boolean {
  return textToSend(text).length > 0;
}

/** 입력칸을 탭해 포커스가 있거나, 글이 있으면 펼친다. 비어 있고 포커스가 없으면 접는다. */
export function composerExpanded(focused: boolean, text: string): boolean {
  return focused || canSend(text);
}

/** 입력 캡슐 높이와 + 원의 지름(v3: 50) */
export const CAPSULE_H = 50;
/** 입력칸 위·아래 안쪽 여백(합 23). 한 줄(27) + 23 = 캡슐 50이라 글자가 세로 가운데에 놓인다. */
export const PAD_TOP = 11;
export const PAD_BOTTOM = 12;
const PAD_V = PAD_TOP + PAD_BOTTOM;
const MIN_LINES = 3;
const MAX_LINES = 6;

/** 줄 높이는 본문 타입 스케일과 현재 글자 배율(배율 상한 적용)에서 계산한다. */
export function composerHeights(fontScale: number): {
  collapsedMin: number;
  expandedMin: number;
  expandedMax: number;
} {
  const body = TYPE_SCALE.body;
  const scale = Math.min(Math.max(fontScale, 0.5), body.maxScale);
  const line = Math.round(body.size * body.leading * scale);
  return {
    collapsedMin: Math.max(CAPSULE_H, line + PAD_V),
    expandedMin: line * MIN_LINES + PAD_V,
    expandedMax: line * MAX_LINES + PAD_V,
  };
}

function unit(t: number): number {
  'worklet';
  return Math.min(Math.max(t, 0), 1);
}

/**
 * 입력창이 펼쳐진 정도 0~1. 글이 있으면 키보드와 상관없이 1이고, 비어 있으면 키보드 진행도(키보드와 같은 프레임)를 따른다.
 * 워클릿이라 UI 스레드에서 프레임마다 계산된다.
 */
export function composerExpansion(progress: number, filled: boolean): number {
  'worklet';
  return filled ? 1 : unit(progress);
}

/** 입력칸 높이 범위. 접힘(최소=최대)에서 펼침(3~6줄)까지 펼친 정도 e로 보간한다. */
export function composerInputHeights(
  h: { collapsedMin: number; expandedMin: number; expandedMax: number },
  e: number,
): { min: number; max: number } {
  'worklet';
  const t = unit(e);
  return {
    min: h.collapsedMin + (h.expandedMin - h.collapsedMin) * t,
    max: h.collapsedMin + (h.expandedMax - h.collapsedMin) * t,
  };
}

/**
 * 입력창 묶음의 세로 이동(translateY, 위가 음수). 입력창 아래 여백이 홈 인디케이터 영역을 이미 포함하므로
 * 키보드 높이에서 그만큼을 빼고 올린다. 키보드가 그 영역을 넘으면 입력창 아래 가장자리는 키보드 위 가장자리에서 항상 12pt 위다.
 * 레이아웃이 아니라 변환이라 UI 스레드에서 가볍다.
 */
export function stickyTranslateY(height: number, safeBottom: number): number {
  'worklet';
  return -Math.max(0, height - safeBottom);
}

/**
 * 키보드 프레임 값을 공유 값에 쓸 시점. 평소에는 움직이는 동안 프레임마다 쓰고,
 * 동작 줄이기면 시작할 때 최종값을 한 번 쓴다. 끝에서는 항상 맞춘다.
 */
export function keyboardWrites(phase: 'start' | 'move' | 'end', reduceMotion: boolean): boolean {
  'worklet';
  if (phase === 'end') return true;
  return phase === 'start' ? reduceMotion : !reduceMotion;
}

/**
 * 입력창 컨트롤 상태(D-90). +는 파일 첨부를 바로 연다(메뉴 없음). 첨부가 안 되는 목 모드에서는 숨기지 않고 비활성으로 둔다(자리·모양 유지).
 * 첨부가 있으면 체크와 "첨부 <이름>". 보내기는 글이 있을 때만 활성, 비면 흐리게.
 */
export function composerControls(a: { text: string; canAttach: boolean; attachment?: string }): {
  plus: { enabled: boolean; icon: 'plus' | 'check'; label: string };
  send: { enabled: boolean; dimmed: boolean };
} {
  const sendable = canSend(a.text);
  return {
    plus: {
      enabled: a.canAttach,
      icon: a.attachment ? 'check' : 'plus',
      label: a.attachment ? `첨부 ${a.attachment}` : '파일 첨부',
    },
    send: { enabled: sendable, dimmed: !sendable },
  };
}

import { TYPE_SCALE } from '../../theme/textStyle';

// 입력 문자열은 그대로 보존한다. 줄바꿈을 바꾸거나 다듬으면 return 한 번에 줄이 두 번 그려지는 깜빡임이 생긴다.
// 앞뒤 공백 정리는 보낼 때만 한다.
export function textToSend(text: string): string {
  return text.trim();
}

export function canSend(text: string): boolean {
  return textToSend(text).length > 0;
}

/** 입력 캡슐 한 줄 높이(v3: 50) */
export const CAPSULE_H = 50;
/**
 * iOS 시스템 글꼴 한 줄 높이 ÷ 글자 크기(SF Pro 어센더 0.952 + 디센더 0.241). 입력칸은 lineHeight를 주지 않으므로
 * (textStyle.inputTextProps) 실제 한 줄은 타입 스케일의 leading(27)이 아니라 이 값(19pt에서 22.7)이다.
 */
export const NATIVE_LEADING = 1.193;
/** 최대 줄 수. 그 뒤는 입력칸 안에서 스크롤한다. */
export const MAX_LINES = 6;
/** 큰 글자에서 위아래 여백의 하한 */
const PAD_MIN = 8;

export interface ComposerMetrics {
  /** 한 줄 높이(pt) */
  line: number;
  /** 위·아래 안쪽 여백(같은 값이라 한 줄이 세로 가운데) */
  pad: number;
  /** 빈 칸·한 줄 높이 */
  min: number;
  /** 최대 줄 수 높이 */
  max: number;
}

/** 입력칸 치수. 글자 배율(상한 적용)에서 한 줄 높이를 내고, 한 줄이 캡슐 50의 세로 가운데에 오도록 여백을 나눈다. */
export function composerMetrics(fontScale: number): ComposerMetrics {
  const body = TYPE_SCALE.body;
  const scale = Math.min(Math.max(fontScale, 0.5), body.maxScale);
  const line = body.size * NATIVE_LEADING * scale;
  const pad = Math.max(PAD_MIN, (CAPSULE_H - line) / 2);
  return { line, pad, min: line + pad * 2, max: line * MAX_LINES + pad * 2 };
}

/**
 * 줄 수에 맞는 캡슐 높이. 빈 칸(0줄)과 한 줄은 같은 높이, 줄이 늘 때마다 한 줄씩, 최대 줄 수에서 멈춘다.
 * 앱에서는 입력칸이 글 높이만큼 스스로 늘고(min~max 사이) 이 함수는 그 높이를 시험으로 고정한다(D-159).
 */
export function composerCapsuleHeight(lines: number, m: ComposerMetrics): number {
  const n = Math.min(Math.max(Math.ceil(lines), 1), MAX_LINES);
  return m.line * n + m.pad * 2;
}

/**
 * 빈 입력칸 높이(D-237). 빈 칸이면 한 줄 높이(min)로 못 박고, 글이 있으면 undefined(입력칸이 글 높이만큼 스스로 큼).
 * 이유: 보내기로 글을 JS에서 비우면 RN Fabric(0.88) iOS 입력칸은 같은 레이아웃 계산 안에서 이전 글(여러 줄)의 상태로 먼저 재고
 * 상태는 그 뒤에 바뀐다. 네이티브 쪽은 JS가 바꾼 글이라 상태를 다시 올리지 않아(textInputDidChange의 _comingFromJS) 재측정이 없다.
 * 그래서 빈 칸은 두세 줄 높이로 남았다. 키보드로 지우는 경우는 네이티브가 상태를 올려 바로 다시 잰다.
 */
export function composerEmptyHeight(text: string, m: ComposerMetrics): number | undefined {
  return text === '' ? m.min : undefined;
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

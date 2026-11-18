// 녹음 탭(RecordingScreen) 표시 모델(D-238). 순수 함수만: 상태 기계(recordingModel·recordingController)는 그대로 두고
// 화면에 무엇을 어느 칸에 둘지만 정한다. 뼈대는 (위) 제목 + 상태 한 줄, (가운데) 주인공 하나, (아래) 주 조작.
import type { RecordingRow } from '../../data/recordings';
import type { StartResult } from './recordingController';
import {
  barRatio,
  clockOf,
  formatLength,
  totalMs,
  type Manifest,
  type Phase,
  type Recording,
} from './recordingModel';
import { statusLine, type StatusLine } from './recordingStatus';

export const SCREEN_TITLE = '수업 녹음';
/** 대기 화면 주인공 아래 한 줄 안내. */
export const IDLE_HINT = '수업이 끝나면 받아써서 정리해 드려요';

export type Control = 'record' | 'stop' | 'pause' | 'resume' | 'mark' | 'end' | 'continue';

/** 버튼 이름(화면 낭독과 버튼 아래 글자). 녹음 시작·수업 끝은 UI 시험(Flows.swift)이 찾는다. */
export const CONTROL_LABEL: Record<Control, string> = {
  record: '녹음 시작',
  stop: '수업 끝',
  pause: '일시정지',
  resume: '다시 녹음',
  mark: '중요 표시',
  end: '끝내기',
  continue: '이어서 녹음',
};

export type Controls =
  | { kind: 'round'; left: Control | null; main: Control; right: Control | null }
  | { kind: 'pair'; primary: Control; secondary: Control };

/** 아래 구역 조작. 주 버튼은 늘 가운데 같은 자리에 있다. */
export function controlsOf(phase: Phase | null): Controls {
  switch (phase) {
    case null:
    case 'stopped':
      return { kind: 'round', left: null, main: 'record', right: null };
    case 'recording':
      return { kind: 'round', left: 'pause', main: 'stop', right: 'mark' };
    case 'paused':
    case 'system_paused':
      return { kind: 'round', left: 'end', main: 'resume', right: 'mark' };
    case 'interrupted':
      return { kind: 'pair', primary: 'continue', secondary: 'end' };
  }
}

const dayOf = (iso: string) => {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

/** 제목 아래 상태 한 줄. 녹음 중·멈춤 표시는 주인공이 하므로 여기는 시작 시각만. */
export function headerLine(s: Recording | null): string {
  if (!s || s.phase === 'stopped') return '녹음 대기 중';
  if (s.phase === 'interrupted')
    return `${dayOf(s.m.started_at)} ${clockOf(s.m.started_at)}에 시작한 녹음`;
  return `${clockOf(s.m.started_at)}에 시작`;
}

/** 끊김 카드: 제목 두 줄(끊긴 사실 / 저장된 길이)과 설명. 길이는 interruptedText와 같은 규칙. */
export function interruptedLines(m: Manifest): { title: string; saved: string; body: string } {
  return {
    title: '지난 녹음이 중간에 끊겼어요',
    saved: `약 ${Math.max(1, Math.round(totalMs(m) / 60_000))}분까지 저장됐어요`,
    body: '이어서 녹음하면 같은 수업에 이어 붙어요.',
  };
}

/** 멈춘 이유 한 줄. */
export function pausedReason(phase: Phase): string | null {
  if (phase === 'paused') return '일시정지 중이에요. 멈춘 동안은 녹음되지 않아요.';
  if (phase === 'system_paused')
    return '전화나 다른 앱 소리 때문에 멈췄어요. 멈춘 동안은 녹음되지 않아요.';
  return null;
}

export type NoticeTone = 'info' | 'warn' | 'error';
export type NoticeAction = 'settings' | 'retry';
/** 알림 줄: 아이콘 + 글 + (있으면) 할 수 있는 행동. 오류 줄은 모두 이 모양이다. */
export type Notice = {
  tone: NoticeTone;
  text: string;
  action: { kind: NoticeAction; label: string } | null;
};

export function startNotice(r: StartResult): Notice | null {
  switch (r) {
    case 'denied':
      return {
        tone: 'error',
        text: '마이크를 쓸 수 없어요. 설정에서 Labre의 마이크를 켜 주세요.',
        action: { kind: 'settings', label: '설정 열기' },
      };
    case 'error':
      return {
        tone: 'error',
        text: '녹음을 시작하지 못했어요.',
        action: { kind: 'retry', label: '다시 시도' },
      };
    case 'background':
      return { tone: 'warn', text: '앱이 화면에 떠 있을 때 시작할 수 있어요.', action: null };
    default:
      return null;
  }
}

export const LOW_SPACE_NOTICE: Notice = {
  tone: 'warn',
  text: '저장 공간이 1GB보다 적어요. 긴 수업은 녹음이 중간에 멈출 수 있어요.',
  action: null,
};

export const LONG_NOTICE: Notice = {
  tone: 'warn',
  text: '3시간 30분이 지났어요. 3시간 55분이 되면 자동으로 끝내고 저장해요.',
  action: null,
};

/** 최근 녹음 카드 한 장: 과목, 날짜·길이, 처리 상태. */
export function recentRow(
  m: Manifest,
  row: RecordingRow | null,
): { title: string; meta: string; status: StatusLine } {
  return {
    title: m.upload?.course ?? row?.courseName ?? '과목 없음',
    meta: `${dayOf(m.started_at)} ${clockOf(m.started_at)} · ${formatLength(totalMs(m))}`,
    status: statusLine(m.upload, row),
  };
}

/**
 * 소리 크기 막대 중 켜질 개수. 녹음기 metering(dBFS)이 없으면 null(막대를 그리지 않는다: 가짜 파형 금지).
 * 일시정지면 null.
 */
export function litBars(level: number | null, paused: boolean, n: number): number | null {
  if (paused || typeof level !== 'number' || !Number.isFinite(level)) return null;
  const r = barRatio({ paused: false, reduceMotion: false, metering: level });
  return r === null ? null : Math.max(1, Math.round(r * n));
}

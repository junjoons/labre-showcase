// 수업 녹음 상태(S-09)와 구두 공지 응답(S-10). 실제 녹음은 하지 않는다.

export type Recording = {
  elapsedSec: number;
  paused: boolean;
  marksSec: number[];
};

export type NoticeDecision = 'pending' | 'registered' | 'ignored';

export function initialRecording(): Recording {
  return { elapsedSec: 0, paused: false, marksSec: [] };
}

export function tick(r: Recording): Recording {
  return r.paused ? r : { ...r, elapsedSec: r.elapsedSec + 1 };
}

export function togglePause(r: Recording): Recording {
  return { ...r, paused: !r.paused };
}

/** 방금 표시: 현재 경과 초를 기록한다. */
export function mark(r: Recording): Recording {
  return { ...r, marksSec: [...r.marksSec, r.elapsedSec] };
}

export function formatTimer(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** 시작 시각(HH:MM)에 경과 초를 더한 시계 시각. */
export function clockAt(startHHMM: string, elapsedSec: number): string {
  const [hh = 0, mm = 0] = startHHMM.split(':').map(Number);
  const total = (hh * 60 + mm + Math.floor(elapsedSec / 60)) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/**
 * 막대 높이 비율. null이면 호출하는 쪽이 애니메이션을 돌린다.
 * 일시정지는 15% 고정, reduced motion은 애니메이션 없이 50% 고정.
 */
export function barRatio(opts: { paused: boolean; reduceMotion: boolean }): number | null {
  if (opts.paused) return 0.15;
  if (opts.reduceMotion) return 0.5;
  return null;
}

export function decideNotice(_current: NoticeDecision, next: NoticeDecision): NoticeDecision {
  return next;
}

export function undoNotice(): NoticeDecision {
  return 'pending';
}

export function noticeResultText(d: NoticeDecision): string | null {
  if (d === 'registered') return '3/25(수)로 등록했어요 · 3/24(화) 18:00에 다시 알려드릴게요';
  if (d === 'ignored') return '무시했어요 · 기존 3/20(금) 일정을 유지해요';
  return null;
}

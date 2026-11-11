import { describe, expect, it } from 'vitest';
import {
  barRatio,
  clockAt,
  endSession,
  isRecording,
  markSession,
  pauseSession,
  startSession,
  tickSession,
  decideNotice,
  formatTimer,
  initialRecording,
  mark,
  noticeResultText,
  tick,
  togglePause,
  undoNotice,
} from './recordingModel';

describe('녹음 타이머', () => {
  it('1초마다 증가하고 일시정지 중에는 멈춘다', () => {
    let r = initialRecording();
    r = tick(tick(r));
    expect(r.elapsedSec).toBe(2);
    r = togglePause(r);
    expect(r.paused).toBe(true);
    expect(tick(r).elapsedSec).toBe(2);
    expect(togglePause(r).paused).toBe(false);
  });

  it('41분 12초는 41:12로 보이고 한 시간을 넘으면 시 단위를 붙인다', () => {
    expect(formatTimer(41 * 60 + 12)).toBe('41:12');
    expect(formatTimer(0)).toBe('00:00');
    expect(formatTimer(3600 + 5)).toBe('1:00:05');
  });

  it('시작 시각에 경과 초를 더해 시계 시각을 만든다', () => {
    expect(clockAt('10:30', 32 * 60 + 9)).toBe('11:02');
  });
});

describe('방금 표시', () => {
  it('표시한 순간의 경과 초를 기록한다', () => {
    let r = tick(tick(initialRecording()));
    r = mark(r);
    expect(r.marksSec).toEqual([2]);
  });
});

describe('막대 상태', () => {
  it('일시정지면 15%로 고정한다', () => {
    expect(barRatio({ paused: true, reduceMotion: false })).toBe(0.15);
    expect(barRatio({ paused: true, reduceMotion: true })).toBe(0.15);
  });

  it('reduced motion이면 애니메이션 없이 고정 값을 쓴다', () => {
    expect(barRatio({ paused: false, reduceMotion: true })).toBe(0.5);
  });

  it('녹음 중이고 움직임이 허용되면 애니메이션(null)을 쓴다', () => {
    expect(barRatio({ paused: false, reduceMotion: false })).toBeNull();
  });
});

describe('구두 공지 등록·무시·되돌리기', () => {
  it('처음에는 응답이 없고 등록하면 등록 문구가 나온다', () => {
    expect(noticeResultText('pending')).toBeNull();
    const s = decideNotice('pending', 'registered');
    expect(s).toBe('registered');
    expect(noticeResultText(s)).toBe('3/25(수)로 등록했어요 · 3/24(화) 18:00에 다시 알려드릴게요');
  });

  it('무시하면 무시 문구가 나오고 되돌리면 대기 상태로 돌아간다', () => {
    const s = decideNotice('pending', 'ignored');
    expect(noticeResultText(s)).toBe('무시했어요 · 기존 3/20(금) 일정을 유지해요');
    expect(undoNotice()).toBe('pending');
  });
});

describe('녹음 탭 상태(대기 ↔ 녹음 중)', () => {
  it('처음은 대기, 시작하면 0초부터 녹음 중', () => {
    expect(isRecording(null)).toBe(false);
    const s = startSession();
    expect(isRecording(s)).toBe(true);
    expect(s).toEqual({ elapsedSec: 0, paused: false, marksSec: [] });
  });
  it('대기 중에는 시계·일시정지·표시가 아무 일도 하지 않는다', () => {
    expect(tickSession(null)).toBeNull();
    expect(pauseSession(null)).toBeNull();
    expect(markSession(null)).toBeNull();
  });
  it('녹음 중에는 기존 동작을 따른다', () => {
    let s = tickSession(tickSession(startSession()));
    s = markSession(s);
    expect(s).toEqual({ elapsedSec: 2, paused: false, marksSec: [2] });
    s = pauseSession(s);
    expect(tickSession(s)).toEqual(s);
  });
  it('수업 끝은 대기 상태로 돌아간다(타이머·표시 초기화)', () => {
    const s = markSession(tickSession(startSession()));
    expect(isRecording(s)).toBe(true);
    expect(endSession()).toBeNull();
    // 다시 시작하면 이전 표시가 남지 않는다
    expect(startSession()).toEqual({ elapsedSec: 0, paused: false, marksSec: [] });
  });
});

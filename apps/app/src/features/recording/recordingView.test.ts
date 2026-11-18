import { describe, expect, it } from 'vitest';
import type { RecordingRow } from '../../data/recordings';
import {
  REC_SETTINGS,
  interruptedText,
  type Manifest,
  type Phase,
  type Recording,
} from './recordingModel';
import {
  CONTROL_LABEL,
  controlsOf,
  headerLine,
  interruptedLines,
  litBars,
  pausedReason,
  recentRow,
  startNotice,
} from './recordingView';

const manifest = (over: Partial<Manifest> = {}): Manifest => ({
  v: 1,
  id: 'r1',
  started_at: new Date(2026, 2, 4, 10, 30).toISOString(),
  settings: REC_SETTINGS,
  takes: [{ file: 'ExpoAudio/a.aac', offset_ms: 0, duration_ms: 17 * 60_000 + 20_000 }],
  marks: [],
  events: [],
  status: 'stopped',
  health_at: new Date(2026, 2, 4, 10, 47).toISOString(),
  consent: null,
  ...over,
});

const rec = (phase: Phase, m = manifest({ status: 'recording' })): Recording => ({
  m,
  phase,
  fileSize: 0,
  grewAt: 0,
  stalled: false,
});

const row = (over: Partial<RecordingRow>): RecordingRow => ({
  id: 'r1',
  courseName: '회로이론',
  startedAt: '2026-03-04T01:30:00.000Z',
  endedAt: '2026-03-04T02:45:00.000Z',
  status: 'ready',
  progress: 100,
  errorCode: null,
  ...over,
});

describe('interruptedLines', () => {
  it('끊긴 녹음 제목을 두 줄로 나누고 저장된 길이는 기존 한 줄 안내와 같다', () => {
    const m = manifest({ status: 'recovered' });
    const l = interruptedLines(m);
    expect(l.title).toBe('지난 녹음이 중간에 끊겼어요');
    expect(l.saved).toBe('약 17분까지 저장됐어요');
    expect(`${l.title} · ${l.saved}`).toBe(interruptedText(m));
  });

  it('1분이 안 돼도 약 1분으로 쓴다(기존 안내와 같은 규칙)', () => {
    const m = manifest({ takes: [{ file: 'a.aac', offset_ms: 0, duration_ms: 5_000 }] });
    expect(interruptedLines(m).saved).toBe('약 1분까지 저장됐어요');
    expect(`${interruptedLines(m).title} · ${interruptedLines(m).saved}`).toBe(interruptedText(m));
  });
});

describe('controlsOf', () => {
  it('주 버튼은 늘 가운데: 대기는 녹음, 녹음 중은 끝, 멈춤은 다시 녹음', () => {
    expect(controlsOf(null)).toEqual({ kind: 'round', left: null, main: 'record', right: null });
    expect(controlsOf('recording')).toEqual({
      kind: 'round',
      left: 'pause',
      main: 'stop',
      right: 'mark',
    });
    for (const p of ['paused', 'system_paused'] as const)
      expect(controlsOf(p)).toEqual({ kind: 'round', left: 'end', main: 'resume', right: 'mark' });
  });

  it('끊김은 이어서 녹음(주)과 끝내기(보조)를 같은 너비로 나란히', () => {
    expect(controlsOf('interrupted')).toEqual({
      kind: 'pair',
      primary: 'continue',
      secondary: 'end',
    });
  });

  it('UI 시험이 찾는 버튼 이름(녹음 시작·수업 끝)을 유지한다', () => {
    expect(CONTROL_LABEL.record).toBe('녹음 시작');
    expect(CONTROL_LABEL.stop).toBe('수업 끝');
    expect(CONTROL_LABEL.continue).toBe('이어서 녹음');
    expect(CONTROL_LABEL.resume).toBe('다시 녹음');
  });
});

describe('headerLine', () => {
  it('상태 한 줄: 대기, 녹음 중 시작 시각, 끊김', () => {
    expect(headerLine(null)).toBe('녹음 대기 중');
    expect(headerLine(rec('recording'))).toBe('10:30에 시작');
    expect(headerLine(rec('paused'))).toBe('10:30에 시작');
    expect(headerLine(rec('interrupted'))).toBe('3/4 10:30에 시작한 녹음');
  });
});

describe('pausedReason', () => {
  it('왜 멈췄는지 한 줄(녹음 중·끊김은 없음)', () => {
    expect(pausedReason('paused')).toContain('일시정지');
    expect(pausedReason('system_paused')).toContain('전화나 다른 앱 소리');
    expect(pausedReason('recording')).toBeNull();
    expect(pausedReason('interrupted')).toBeNull();
  });
});

describe('startNotice', () => {
  it('권한 없음은 설정 열기, 시작 실패는 다시 시도, 백그라운드는 행동 없이', () => {
    expect(startNotice('denied')).toMatchObject({ tone: 'error', action: { kind: 'settings' } });
    expect(startNotice('error')).toMatchObject({ tone: 'error', action: { kind: 'retry' } });
    expect(startNotice('background')).toMatchObject({ tone: 'warn', action: null });
    expect(startNotice('ok')).toBeNull();
    expect(startNotice('busy')).toBeNull();
  });
});

describe('recentRow', () => {
  it('과목·날짜·길이·상태', () => {
    const r = recentRow(manifest(), row({ status: 'ready' }));
    expect(r.title).toBe('회로이론');
    expect(r.meta).toBe('3/4 10:30 · 17분');
    expect(r.status).toMatchObject({ text: '정리 끝', tone: 'done', canRetry: false });
  });

  it('기기에 고른 과목이 서버 이름보다 앞서고, 둘 다 없으면 과목 없음', () => {
    const up = {
      course: '디지털논리',
      takeBytes: null,
      parts: null,
      created: false,
      sent: [],
      signedAt: null,
      error: 'error' as const,
      cleaned: false,
    };
    const r = recentRow(manifest({ upload: up }), null);
    expect(r.title).toBe('디지털논리');
    expect(r.status).toMatchObject({ tone: 'error', canRetry: true });
    expect(recentRow(manifest(), null).title).toBe('과목 없음');
  });

  it('받아쓰는 중 퍼센트', () => {
    expect(recentRow(manifest(), row({ status: 'transcribing', progress: 42 })).status.text).toBe(
      '받아쓰는 중 42%',
    );
  });
});

describe('litBars', () => {
  it('네이티브 소리 크기 값이 없으면 막대를 그리지 않는다(가짜 파형 금지)', () => {
    expect(litBars(null, false, 12)).toBeNull();
    expect(litBars(Number.NaN, false, 12)).toBeNull();
  });
  it('일시정지면 그리지 않는다', () => {
    expect(litBars(-10, true, 12)).toBeNull();
  });
  it('dBFS를 켜진 막대 수로(-60 이하 바닥 1개, 0은 전부)', () => {
    expect(litBars(0, false, 12)).toBe(12);
    expect(litBars(-30, false, 12)).toBe(6);
    expect(litBars(-90, false, 12)).toBe(1);
  });
});

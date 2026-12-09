import { describe, expect, it } from 'vitest';
import type { RecordingRow } from '../../data/recordings';
import type { UploadState } from './recordingModel';
import { isSettled, statusLine } from './recordingStatus';

const row = (over: Partial<RecordingRow>): RecordingRow => ({
  id: 'r',
  courseName: null,
  startedAt: '2026-11-16T01:30:00Z',
  endedAt: null,
  status: 'uploading',
  progress: 0,
  errorCode: null,
  ...over,
});
const up = (error: UploadState['error']): UploadState => ({
  course: null,
  takeBytes: null,
  parts: null,
  created: false,
  sent: [],
  signedAt: null,
  error,
  cleaned: false,
});

describe('상태 줄', () => {
  it('올리는 중 → 확인 중 → 받아쓰는 중 n% → 정리 중 → 정리 끝', () => {
    expect(statusLine(up(null), null).text).toBe('올리는 중');
    expect(statusLine(up(null), row({})).text).toBe('올리는 중');
    expect(statusLine(undefined, row({ status: 'uploaded' })).text).toBe('확인 중');
    expect(statusLine(undefined, row({ status: 'verifying' })).text).toBe('확인 중');
    expect(statusLine(undefined, row({ status: 'transcribing', progress: 42 })).text).toBe(
      '받아쓰는 중 42%',
    );
    expect(statusLine(undefined, row({ status: 'transcribed' })).text).toBe('정리 중');
    expect(statusLine(undefined, row({ status: 'summarizing' })).text).toBe('정리 중');
    expect(statusLine(undefined, row({ status: 'ready' }))).toMatchObject({
      text: '정리 끝',
      tone: 'done',
    });
  });

  it('짧음·빈 녹음·실패는 쉬운 말 한 줄, upload_* 실패만 [다시 올리기]', () => {
    expect(statusLine(undefined, row({ status: 'short' })).text).toMatch(/2분보다 짧/);
    expect(statusLine(undefined, row({ status: 'empty' })).text).toMatch(/말소리가/);
    const fileFail = statusLine(undefined, row({ status: 'failed', errorCode: 'upload_mismatch' }));
    expect(fileFail.canRetry).toBe(true);
    const sttFail = statusLine(undefined, row({ status: 'failed', errorCode: 'stt_timeout' }));
    expect(sttFail).toMatchObject({ text: '받아쓰기에 실패했어요', canRetry: false });
    expect(statusLine(undefined, row({ status: 'uploaded', errorCode: 'stt_cap' })).text).toMatch(
      /한도/,
    );
  });

  it('주간 한도·체험 종료는 월요일 안내·끝났다는 안내(warn)', () => {
    expect(
      statusLine(undefined, row({ status: 'uploaded', errorCode: 'stt_cap_week' })),
    ).toMatchObject({
      text: '이번 주 받아쓰기 한도를 넘었어요 · 월요일에 이어서 받아써요',
      tone: 'warn',
      canRetry: false,
    });
    expect(
      statusLine(undefined, row({ status: 'uploaded', errorCode: 'stt_ended' })),
    ).toMatchObject({
      text: '체험 기간이 끝나 받아쓰지 않아요',
      tone: 'warn',
    });
  });

  it('서버가 받기 전 기기 오류는 그 오류 문구', () => {
    expect(statusLine(up('offline'), null).text).toBe('인터넷에 연결되면 이어서 올려요');
    expect(statusLine(up('too_large'), row({})).canRetry).toBe(false);
    expect(statusLine(up('forbidden'), row({})).canRetry).toBe(true);
    // 서버가 이미 받았으면 기기 오류보다 서버 상태
    expect(statusLine(up('offline'), row({ status: 'verifying' })).text).toBe('확인 중');
  });

  it('끝난 상태면 그만 읽는다', () => {
    expect(isSettled(row({ status: 'ready' }))).toBe(true);
    expect(isSettled(row({ status: 'transcribing' }))).toBe(false);
    expect(isSettled(null)).toBe(false);
  });
});

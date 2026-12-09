// 녹음 처리 상태를 쉬운 말 한 줄로(S-10, 녹음 탭 최근 녹음). 표는 여기 한곳이다.
import type { RecordingRow } from '../../data/recordings';
import type { UploadError, UploadState } from './recordingModel';
import { isUploadFailure } from './upload';

export type StatusLine = {
  text: string;
  tone: 'progress' | 'done' | 'warn' | 'error';
  /** [다시 올리기]를 보일지. */
  canRetry: boolean;
};

const UPLOAD_ERROR: Record<UploadError, StatusLine> = {
  offline: { text: '인터넷에 연결되면 이어서 올려요', tone: 'warn', canRetry: true },
  auth: {
    text: '로그인이 풀려 올리기를 멈췄어요 · 다시 로그인하면 이어서 올려요',
    tone: 'warn',
    canRetry: true,
  },
  forbidden: { text: '올리기가 거절됐어요 · 다시 올려 주세요', tone: 'error', canRetry: true },
  too_large: { text: '파일이 너무 커서 올리지 못했어요', tone: 'error', canRetry: false },
  missing_file: { text: '녹음 파일을 찾지 못해 올리지 못했어요', tone: 'error', canRetry: false },
  error: { text: '올리지 못했어요 · 다시 올려 주세요', tone: 'error', canRetry: true },
};

const line = (text: string, tone: StatusLine['tone'] = 'progress'): StatusLine => ({
  text,
  tone,
  canRetry: false,
});

/** 서버 행이 있으면 그 상태, 서버가 받기 전이면 기기 올리기 상태. */
export function statusLine(upload: UploadState | undefined, row: RecordingRow | null): StatusLine {
  if (!row || row.status === 'uploading') {
    if (upload?.error) return UPLOAD_ERROR[upload.error];
    return line('올리는 중');
  }
  switch (row.status) {
    case 'uploaded':
      if (row.errorCode === 'stt_cap')
        return line('오늘 받아쓰기 한도를 넘었어요 · 내일 이어서 받아써요', 'warn');
      if (row.errorCode === 'stt_points_exhausted' || row.errorCode === 'stt_total_cap')
        return line('받아쓰기가 잠시 멈췄어요 · 다시 열리면 이어서 해요', 'warn');
      if (row.errorCode === 'stt_cap_week')
        return line('이번 주 받아쓰기 한도를 넘었어요 · 월요일에 이어서 받아써요', 'warn');
      if (row.errorCode === 'stt_ended') return line('체험 기간이 끝나 받아쓰지 않아요', 'warn');
      return line('확인 중');
    case 'verifying':
      return line('확인 중');
    case 'transcribing':
      return line(`받아쓰는 중 ${Math.max(0, Math.min(100, Math.round(row.progress)))}%`);
    case 'transcribed':
    case 'summarizing':
      return line('정리 중');
    case 'ready':
      return line('정리 끝', 'done');
    case 'short':
      return line('2분보다 짧아서 받아쓰지 않았어요', 'warn');
    case 'empty':
      return line('말소리가 들리지 않아 받아쓸 내용이 없어요', 'warn');
    case 'failed':
      return isUploadFailure(row)
        ? {
            text: '파일이 제대로 올라가지 않았어요 · 다시 올려 주세요',
            tone: 'error',
            canRetry: true,
          }
        : line('받아쓰기에 실패했어요', 'error');
  }
  return line('올리는 중');
}

/** 화면이 떠 있을 때 서버 상태를 다시 읽을지(끝난 상태면 그만 읽는다). */
export const isSettled = (row: RecordingRow | null) =>
  !!row && ['ready', 'short', 'empty', 'failed'].includes(row.status);

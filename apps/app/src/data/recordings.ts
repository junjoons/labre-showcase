// 수업 녹음 올리기·처리 상태의 데이터 모양(029_recordings.sql 계약: recording_create, recording_upload_restart,
// recording_set_course, 버킷 recordings의 {uid}/{녹음 id}/<take>-<seq>.aac).

export type RecordingStatus =
  | 'uploading'
  | 'uploaded'
  | 'verifying'
  | 'transcribing'
  | 'transcribed'
  | 'short'
  | 'empty'
  | 'summarizing'
  | 'ready'
  | 'failed';

/** recording_create 인자. 키 이름은 서버 jsonb 모양 그대로다(모르는 키가 있으면 서버가 거부한다). */
export interface RecordingCreate {
  id: string;
  startedAt: string;
  endedAt: string | null;
  courseName: string | null;
  sampleRate: number;
  bitrate: number;
  takes: { take: number; approx_ms: number; bytes: number }[];
  parts: { take: number; seq: number; bytes: number }[];
  marks: { take: number; media_ms: number; wall_ts: string }[];
  events: { type: string; wall_ts: string; take: number; media_ms: number }[];
  consentVersion: string;
  consentedAt: string;
}

/** 학생에게 보이는 녹음 행(RLS 자기 것만). */
export interface RecordingRow {
  id: string;
  courseName: string | null;
  startedAt: string;
  endedAt: string | null;
  status: RecordingStatus;
  progress: number;
  errorCode: string | null;
}

/** 서명 업로드 URL 하나. headers는 PUT에 그대로 싣는다(학생 토큰 없음: 서명이 권한이다). */
export interface SignedPart {
  take: number;
  seq: number;
  url: string;
  headers: Record<string, string>;
}

/** Storage 목록의 조각 객체(<take>-<seq>.aac, 바이트 수). */
export interface StoredPart {
  name: string;
  size: number;
}

/** HTTP 응답 코드를 실은 오류. 네트워크 실패(fetch가 던짐)와 구분한다. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** 수업 녹음 올리기에 쓰는 조회와 RPC. DataProvider가 구현한다. */
export interface RecordingApi {
  /** 학생 과목 이름(enrollments.course_name, user_items.course). 겹치지 않게, 가나다순. */
  getCourses(): Promise<string[]>;
  /** recording_create. 이미 있는 id면 HttpError(409). */
  createRecording(r: RecordingCreate): Promise<void>;
  /** 조각마다 서명 업로드 URL(2시간 유효)을 한 번에 받는다. */
  signRecordingUploads(id: string, parts: { take: number; seq: number }[]): Promise<SignedPart[]>;
  /** 자기 접두사 {uid}/{id}의 조각 목록. */
  listRecordingParts(id: string): Promise<StoredPart[]>;
  /** ids가 있으면 그 행들, 없으면 최근 limit개(started_at 내림차순). */
  getRecordings(q: { ids?: string[]; limit?: number }): Promise<RecordingRow[]>;
  /** recording_upload_restart. upload_* 실패였던 행을 uploading으로 되돌렸으면 true. */
  restartRecordingUpload(id: string): Promise<boolean>;
  /** recording_set_course. null이면 과목 없음. */
  setRecordingCourse(id: string, course: string | null): Promise<boolean>;
}

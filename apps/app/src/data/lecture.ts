// 수업 녹음 정리의 데이터 모양(030_lecture_notes.sql: lecture_notes, lecture_items, lecture_item_decide).
// 날짜는 YYYY-MM-DD(서울), 시각은 HH:mm. 모델이 쓴 글은 quote와 정리글뿐이고 나머지는 DB 칸이다.

export type LectureItemKind = 'quiz' | 'exam' | 'assignment' | 'notice' | 'change' | 'other';
export type LectureItemStatus = 'pending' | 'approved' | 'ignored' | 'registered' | 'failed';
/** lecture_item_decide의 p_decision. undo는 등록 전(approved·ignored)만 서버가 받는다. */
export type LectureDecision = 'approve' | 'ignore' | 'undo';

/** 말로 한 공지·과제·시험 후보 하나(lecture_items 행, RLS 자기 것만). */
export interface LectureItem {
  id: string;
  recordingId: string;
  kind: LectureItemKind;
  title: string;
  /** 받아쓴 글 원문 그대로 */
  quote: string;
  /** 녹음에서 들은 위치(ms). 코드가 블록에서 정한 값 */
  startMs: number;
  resolvedDate: string | null;
  /** 말했을 때만 */
  resolvedTime: string | null;
  /** 고를 수 있는 날짜. 결정은 이 안의 값만 받는다 */
  dateCandidates: string[];
  /** 검산 경고 코드 */
  checks: string[];
  /** 같은 과목 LMS 항목의 기존 마감 날짜(lms_conflict.due_at) */
  lmsPreviousYmd: string | null;
  confidence: number;
  needsConfirmation: boolean;
  status: LectureItemStatus;
  chosenDate: string | null;
  registeredItemId: string | null;
  /** 등록 단계가 건 하루 전 알림 루틴 번호. 없으면 null */
  reminderSeq: number | null;
  reminderError: string | null;
}

/** 내가 표시한 순간 하나(lecture_notes.marked_moments). */
export interface LectureMark {
  atMs: number;
  summary: string;
  actionable: boolean;
}

export interface LectureNotes {
  quickReview: string[];
  detailedNotes: string;
  marks: LectureMark[];
}

/** 수업 정리 조회와 결정. DataProvider가 구현한다. */
export interface LectureApi {
  /** 이 녹음의 후보 전부(start_ms 순). 없으면 빈 배열 */
  getLectureItems(recordingId: string): Promise<LectureItem[]>;
  /** 정리가 아직 없으면 null */
  getLectureNotes(recordingId: string): Promise<LectureNotes | null>;
  /** lecture_item_decide. date는 approve에서 후보 중 하나를 고를 때만. 서버가 거부하면 던진다 */
  decideLectureItem(id: string, decision: LectureDecision, date?: string): Promise<void>;
}

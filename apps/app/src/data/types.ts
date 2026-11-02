import type { Clock } from '../../../../packages/shared/src/ports/index';

export type { Clock };

export type DeadlineSource = 'LMS' | '학사' | '학과' | '공과대학' | '학생회' | '구두';
export type DeadlineTag = 'D-1' | '변경' | '확인 필요' | '선택' | '일반';
export type ReportReason = 'not-target' | 'done' | 'wrong-date' | 'other';
export type OralDecision = 'register' | 'ignore';

export interface Profile {
  name: string;
  department: string;
  grade: number;
}

export interface DeadlineItem {
  id: string;
  title: string;
  course?: string;
  /** 서울 기준 YYYY-MM-DD */
  ymd: string;
  /** HH:mm */
  time: string;
  source: DeadlineSource;
  tag: DeadlineTag;
  todo: string;
  why: string;
  originalUrl: string;
  confidence: number;
  /** 원문 문장과 출처 줄, 모호한 부분(quote 안의 부분 문자열) */
  quote?: string;
  quoteMark?: string;
  sourceLine?: string;
  /** 대상 조건 */
  target?: string;
  /** 확신도 한 줄 이유 */
  confidenceNote?: string;
  /** 변경 공지일 때 이전 기한 */
  previous?: string;
  /** 신고해서 목록에서 빠진 상태 */
  reported?: ReportReason;
}

export interface WeekView {
  /** 월요일 YYYY-MM-DD */
  start: string;
  /** 해당 안 됨으로 뺀 항목은 제외 */
  deadlines: DeadlineItem[];
  changes: DeadlineItem[];
  needsCheck: DeadlineItem[];
}

export interface OralNotice {
  id: string;
  course: string;
  title: string;
  previousYmd: string;
  newYmd: string;
  quote: string;
  confidence: number;
  decision?: OralDecision;
}

/** 화면이 쓰는 조회와 응답 전부. Supabase 제공자도 같은 인터페이스를 구현한다. */
export interface DataProvider {
  /** 화면이 쓰는 현재 시각. 목 모드는 데이터 기준일에 고정, Supabase는 실제 시각. */
  now(): Date;
  getProfile(): Promise<Profile>;
  getWeek(start?: string): Promise<WeekView>;
  getDeadline(id: string): Promise<DeadlineItem | null>;
  /** "나한테 해당 안 됨". 목록에서 빠지고 getDeadline에는 reported가 남는다. */
  reportNotApplicable(id: string, reason: ReportReason): Promise<void>;
  undoReport(id: string): Promise<void>;
  getOralNotices(): Promise<OralNotice[]>;
  decideOralNotice(id: string, decision: OralDecision): Promise<void>;
  undoOralDecision(id: string): Promise<void>;
}

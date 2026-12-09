import type { Clock } from '../../../../packages/shared/src/ports/index';
import type {
  SchoolLoginCard,
  SchoolLoginCardSite,
  SchoolLoginResult,
} from '../../../../packages/shared/src/schema/school-login-card';
import type { MemoryKind, ReplyTone } from '../../../../packages/shared/src/schema/memory';
import type { RoutineStatus, RoutineTrigger } from '../../../../packages/shared/src/schema/routine';
import type { RoutineView } from '../../../../packages/shared/src/templates/routine';
import type { LectureApi } from './lecture';
import type { RecordingApi } from './recordings';

export type { Clock };

export type DeadlineSource = 'LMS' | '학사' | '학과' | '공과대학' | '학생회' | '구두' | '직접';
export type DeadlineTag = 'D-1' | '변경' | '확인 필요' | '선택' | '일반';
export type ReportReason = 'not-target' | 'done' | 'wrong-date' | 'other';

export interface Profile {
  name: string;
  /** 모르면 null. 화면은 있는 값만 보인다. */
  department: string | null;
  grade: number | null;
  /** 체험 모드 계정(profiles.demo). 없으면 false로 다룬다. */
  demo?: boolean;
}

/** service_status RPC: 워커가 살아 있는지와 일시정지인지 두 값만. */
export interface ServiceStatus {
  online: boolean;
  paused: boolean;
}

/**
 * 이번 주(월요일 0시 서울부터) 내 사용량(D-252, D-596에서 오늘 → 이번 주). 화면은 퍼센트로만 바꿔 보이고 돈 액수는 보이지 않는다.
 * 돈·초 칸은 student_usage_daily의 그 주 행 합(없으면 0), totalUsd는 aiUsd+kernelUsd+sttUsd+notesUsd,
 * webTasks는 tasks 표의 그 주 웹 작업(kind=agent) 수.
 */
export interface UsageWeek {
  totalUsd: number;
  aiUsd: number;
  kernelUsd: number;
  sttUsd: number;
  notesUsd: number;
  sttSeconds: number;
  webTasks: number;
}

export interface DeadlineItem {
  id: string;
  title: string;
  course?: string;
  /** 서울 기준 YYYY-MM-DD */
  ymd: string;
  /** HH:mm */
  time: string;
  /** 끝나는 시각 HH:mm(시험·행사처럼 시간대가 있는 일정, 선택). 있으면 상세에 '시작–끝'으로 보인다 */
  endTime?: string;
  /** 시각을 말하지 않은 구두 마감(user_items.due_time_unknown). true면 날짜만 보이고 time(23:59)은 보이지 않는다 */
  timeUnknown?: boolean;
  source: DeadlineSource;
  tag: DeadlineTag;
  todo: string;
  /** LMS 항목 유형. 영상(출결 항목)은 'video', 과제·토론은 user_items.item_type(D-73), 그 밖은 비운다 */
  itemKind?: 'video' | 'assignment' | 'discussion';
  /** 과제·토론이 열리는 날(ISO, user_items.opens_at). 미래일 때만 "시작 ~ 마감"으로 보인다 */
  opensAt?: string;
  /** 영상 길이(분, user_items.duration_sec). 영상 행만 */
  minutes?: number;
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
  /** 정리한 제목(user_items.summary_title, D-517) */
  summaryTitle?: string;
  /** 무엇을(user_items.summary_what, D-517) */
  summaryWhat?: string;
  /** 어디에(user_items.summary_where, D-517) */
  summaryWhere?: string;
  /** 범위(user_items.summary_scope, 049). 값이 없으면 칸을 생략한다 */
  summaryScope?: string;
  /** 챙길 것(user_items.summary_bring, 049). 값이 없으면 칸을 생략한다 */
  summaryBring?: string;
  /** 제출 완료 여부(status '완료' 또는 user_items.submitted true) */
  submitted?: boolean;
  /** 제출 시각 ISO(user_items.submitted_at, D-203) */
  submittedAt?: string;
  /** 마감일 없는 행(due_at null, D-516). true면 ymd·time은 빈 문자열이며 날짜 계산에 쓰지 않는다 */
  undated?: boolean;
}

/** 지난 미제출 과제·토론 요약(최대 3개와 이번 학기 총 개수). */
export interface OverdueSummary {
  items: DeadlineItem[];
  total: number;
}

export interface WeekView {
  /** 월요일 YYYY-MM-DD */
  start: string;
  /** 해당 안 됨으로 뺀 항목은 제외 */
  deadlines: DeadlineItem[];
  changes: DeadlineItem[];
  needsCheck: DeadlineItem[];
}

/** 일정 탭에 함께 보이는 리마인더 한 회차(routines·routine_runs에서 주간 범위로 펼친 결과). */
export interface WeekReminder {
  /** routine.id와 occurrence_key를 이은 문자열(`${routineId}:${occurrenceKey}`) */
  id: string;
  routineId: string;
  seq: number;
  title: string;
  /** 서울 기준 YYYY-MM-DD */
  ymd: string;
  /** 서울 기준 HH:mm */
  time: string;
  /** 실행 시각 ISO */
  at: string;
  trigger: RoutineTrigger;
  /** at < now */
  past: boolean;
}

/** 살아 있는 AI 데이터 공유 동의(D-11). 철회했거나 동의한 적 없으면 null로 다룬다. */
export interface AiConsent {
  version: string;
  /** 서버(또는 목 시계) 기준 ISO 시각 */
  consentedAt: string;
}

/** 학생에게 보이는 기억 하나(memories 행). seq는 대화의 기억 번호 m<seq>와 같다. */
export interface MemoryItem {
  seq: number;
  kind: MemoryKind;
  body: string;
  /** global, course:<과목>, feature:<이름> */
  scope: string;
  /** memories.source: explicit, correction, inferred, app_edit */
  source: string;
  /** 서버 ISO 시각 */
  createdAt: string;
  /** 근거가 된 학생의 말(memories.evidence_quote). 없으면 null이나 생략 */
  evidenceQuote?: string | null;
  /** memories.origin(D-362). 없는 옛 서버 응답이면 생략하고 화면이 source에서 정한다 */
  origin?: MemoryOrigin;
  /** memories.created_by: chat_agent, consolidator, app, proposal, review, fact_tool. 생략 가능 */
  createdBy?: string;
}

/** 기억의 출처. packages/shared의 ORIGINS와 같은 다섯 낱말 */
export type MemoryOrigin =
  'student_said' | 'card_pick' | 'code_computed' | 'external' | 'model_inferred';

/** 기억 화면의 설정 표시 행(profiles). 지우기 대상이 아니라 대화로 바꾼다. */
export interface MemorySettings {
  deadlineLine: string | null;
  replyTone: ReplyTone;
}

export interface MemoryOverview {
  items: MemoryItem[];
  settings: MemorySettings;
}

/** 학생에게 보이는 루틴 하나(routines 행). seq는 대화의 루틴 번호 r<seq>와 같다. 설명 문구는 D-59 describeRoutine이 칸에서 만든다. */
export type RoutineItem = Omit<RoutineView, 'status'> & {
  seq: number;
  status: RoutineStatus;
  /** 다음 실행 ISO. 없으면 null */
  nextRunAt: string | null;
};

/** routine_user_set_status가 받는 값 */
export type RoutineSet = 'active' | 'paused' | 'cancelled';

/** 화면이 쓰는 조회와 응답 전부. Supabase 제공자도 같은 인터페이스를 구현한다. */
export interface DataProvider extends RecordingApi, LectureApi {
  /** 화면이 쓰는 현재 시각. 목 모드는 데이터 기준일에 고정, Supabase는 실제 시각. */
  now(): Date;
  getProfile(): Promise<Profile>;
  /** 온보딩에서 고른 학과·학년을 내 profiles 행에 남긴다(D-250). 준 열만 바꾼다. */
  saveProfile(v: { department?: string; grade?: number }): Promise<void>;
  getWeek(start?: string): Promise<WeekView>;
  /** 그 주(월요일 YYYY-MM-DD, 기본값은 getWeek과 같은 이번 주 월요일)에 예정·발송된 리마인더 회차 목록. */
  getWeekReminders(start?: string): Promise<WeekReminder[]>;
  /** 서울 기준 [fromYmd, toYmd] 범위 안의 일정 전부(폐기·신고 제외, 제출 완료 포함, due_at 오름차순). */
  getSchedule(fromYmd: string, toYmd: string): Promise<DeadlineItem[]>;
  /** 이번 학기 안 마감이 지났고 안 낸 과제·토론(최신 마감순 최대 3개와 총 개수). */
  getOverdue(): Promise<OverdueSummary>;
  /** 마감일이 없는 미제출 과제·토론(폐기·완료·신고 제외, 제목순). */
  getUndated(): Promise<DeadlineItem[]>;
  /** [fromYmd, toYmd] 범위의 리마인더 회차 목록(걸치는 월요일마다 getWeekReminders 합침, 실패한 주는 빈 목록). */
  getScheduleReminders(fromYmd: string, toYmd: string): Promise<WeekReminder[]>;
  getDeadline(id: string): Promise<DeadlineItem | null>;
  /** "나한테 해당 안 됨". 목록에서 빠지고 getDeadline에는 reported가 남는다. */
  reportNotApplicable(id: string, reason: ReportReason): Promise<void>;
  undoReport(id: string): Promise<void>;
  /** 마지막으로 공지·일정을 가져온 시각(ISO). 기록이 없으면 null이라 화면은 시각 줄을 숨긴다. */
  getLastSync(): Promise<string | null>;
  getAiConsent(): Promise<AiConsent | null>;
  /** 문구 버전으로 동의를 기록한다. null이면 철회. 기록 뒤 상태를 돌려준다. */
  setAiConsent(version: string | null): Promise<AiConsent | null>;
  /** 학생이 볼 수 있는 기억 전부와 설정 표시 값(RLS). */
  getMemories(): Promise<MemoryOverview>;
  /** 기억 하나 지우기(memory_user_delete). 승인 카드 없이 바로. 대화 원문은 남는다. */
  deleteMemory(seq: number): Promise<void>;
  /** 24시간 안에 지운 기억 되돌리기(memory_user_restore). 못 되돌리면 던진다. */
  restoreMemory(seq: number): Promise<void>;
  /** 기억 모두 지우기(memory_user_delete_all, 고정 확인 문자열). 되돌릴 수 없다. */
  deleteAllMemories(): Promise<void>;
  /** 내 루틴 중 켜짐·꺼짐 행(RLS). 지운 것은 없다. */
  getRoutines(): Promise<RoutineItem[]>;
  /** 끄기·켜기·지우기·24시간 안 되돌리기(routine_user_set_status). 승인 카드 없이 바로(Q-27). 실패하면 던진다. */
  setRoutineStatus(seq: number, status: RoutineSet): Promise<void>;
  /** 체험 모드를 켠다(start_demo RPC, 한 방향). 학교 계정을 이은 학생이면 던진다. */
  startDemo(): Promise<void>;
  /**
   * 계정 삭제 접수(request_account_deletion RPC). Sign in with Apple 재인증으로 받은 인증 코드는 이 호출의 인자로만 간다
   * (저장·기록 금지). 서버의 삭제 줄이 Apple 철회, 자료 삭제, 계정 행 삭제를 이어서 한다. 실패하면 던진다.
   */
  requestAccountDeletion(appleCode: string): Promise<void>;
  /** 서비스 상태(service_status RPC). 읽지 못하면 던진다. */
  serviceStatus(): Promise<ServiceStatus>;
  /** 오늘(서울 날짜) 내 사용량. 읽지 못하면 던지지 않고 null(모름). */
  getUsageWeek(): Promise<UsageWeek | null>;
  /** 라이브 뷰 '내가 할게'(handoff_take_over). 시간이 지났거나 내 작업이 아니면 false. 던지지 않는다. */
  handoffTakeOver(taskId: string): Promise<boolean>;
  /** 라이브 뷰에 들어와 있는 동안 시한을 다시 잰다(handoff_touch). 던지지 않는다. */
  handoffTouch(taskId: string): Promise<boolean>;
  /** '다 했어요'(handoff_finish). true면 서버가 작업을 이어 간다. 던지지 않는다. */
  handoffFinish(taskId: string): Promise<boolean>;
  /**
   * 대화 안 학교 계정 연결 카드의 결과 행(D-318). 값 없는 고정 글 body와 결과 card만 messages에 in 행으로 쓴다.
   * 카드 id가 uuid가 아니면 쓰기 전에 던진다. site는 saved 고정 글만 고른다(생략 = 한양대, D-609).
   * 결과 card 모양은 사이트와 상관없이 같고 아이디·비밀번호·주소는 어디에도 없다.
   */
  sendLoginResult(
    cardId: string,
    result: SchoolLoginResult,
    site?: SchoolLoginCardSite,
  ): Promise<void>;
  /**
   * 학생이 + 메뉴에서 부른 계정 연결 카드 행(D-624). messages에 out 행 하나(card_ref school_login:<card_id>)를 쓴다.
   * card는 schoolLoginCardSchema를 통과하고 by 'student'여야 하며 body는 그 사이트의 고정 글이어야 한다(주소 없음).
   * 아니면 쓰기 전에 던진다. 오류는 상태 코드만 담는다.
   */
  postAccountLoginCard(card: SchoolLoginCard, body: string): Promise<void>;
}

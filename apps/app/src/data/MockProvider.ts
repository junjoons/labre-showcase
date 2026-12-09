import { semesterStart, weekStart } from '../../../../packages/shared/src/date/seoul';
import {
  schoolLoginCardSchema,
  type SchoolLoginCard,
  type SchoolLoginCardSite,
  type SchoolLoginResult,
} from '../../../../packages/shared/src/schema/school-login-card';
import { schoolLoginCardBody } from '../../../../packages/shared/src/templates/school-login';
import { expandWeekReminders, type ReminderRoutineRow } from '../features/week/reminderWeek';
import type {
  AiConsent,
  Clock,
  DataProvider,
  DeadlineItem,
  MemoryItem,
  MemoryOverview,
  MemorySettings,
  OverdueSummary,
  Profile,
  ServiceStatus,
  UsageWeek,
  RoutineItem,
  RoutineSet,
  ReportReason,
  WeekReminder,
  WeekView,
} from './types';
import type { LectureDecision, LectureItem, LectureNotes } from './lecture';
import { MOCK_LECTURE_ROWS, mockLectureItems, mockLectureNotes } from './mockLecture';
import {
  HttpError,
  type RecordingCreate,
  type RecordingRow,
  type RecordingStatus,
  type SignedPart,
  type StoredPart,
} from './recordings';
import { collectScheduleReminders, seoulRangeBounds } from './scheduleRange';

const SEED: DeadlineItem[] = [
  {
    id: 'dl-circuit-w1',
    title: '회로이론 1주차 강의 영상',
    course: '회로이론',
    ymd: '2026-03-05',
    time: '23:59',
    source: 'LMS',
    tag: 'D-1',
    todo: '강의 영상 끝까지 시청 (52분) · 출결 반영',
    itemKind: 'video',
    why: '회로이론 수강 중 · HY-ON 수강 목록 기준',
    originalUrl: 'https://lms.example.com/circuit/w1',
    confidence: 0.97,
    quote: '1주차 강의 영상은 3월 5일(목) 23:59까지 시청해야 출석으로 인정됩니다.',
    sourceLine: 'HY-ON · 회로이론 강의 캘린더 · 2/28 게시',
    target: '회로이론 수강생 전체',
    confidenceNote: 'LMS 일정에서 바로 가져왔어요.',
  },
  {
    id: 'dl-course-change',
    title: '수강정정 마감',
    ymd: '2026-03-06',
    time: '17:00',
    source: '학사',
    tag: '일반',
    todo: '수강신청 사이트에서 정정',
    why: '본교 학사 공지 · 전체 학생 대상',
    originalUrl: 'https://academic.example.com/notice/1',
    confidence: 0.95,
  },
  {
    id: 'dl-em-hw1',
    title: '전자기학 과제 1',
    course: '전자기학',
    ymd: '2026-03-06',
    time: '23:59',
    source: 'LMS',
    tag: '일반',
    todo: '파일 제출',
    why: '전자기학 수강 중 · HY-ON 수강 목록 기준',
    originalUrl: 'https://lms.example.com/em/hw1',
    confidence: 0.97,
  },
  {
    id: 'dl-phys-lab',
    title: '일반물리학및실험2 1주차 실험',
    course: '일반물리학및실험2',
    ymd: '2026-03-10',
    time: '10:30',
    source: '학과',
    tag: '변경',
    todo: '실험실에서 진행',
    why: '일반물리학및실험2 수강 중',
    originalUrl: 'https://dept.example.com/notice/2',
    confidence: 0.9,
    previous: '2026-03-03',
  },
  {
    id: 'dl-scholarship',
    title: '교내장학 신청',
    ymd: '2026-03-09',
    time: '17:00',
    source: '공과대학',
    tag: '확인 필요',
    todo: '장학 신청서 제출 (학과 사무실 온라인 접수)',
    why: '융합전자공학부 재학생 대상 공지',
    quote: '신청 대상: 재학생 (단, 성적우수장학은 3학년 이상)',
    quoteMark: '(단, 성적우수장학은 3학년 이상)',
    sourceLine: '학과 공지 원문',
    target: '재학생 · 성적우수장학은 3학년 이상일 수 있음',
    confidenceNote: '대상 조건이 두 가지로 적혀 있어요.',
    originalUrl: 'https://eng.example.com/notice/3',
    confidence: 0.48,
  },
];

/** 목 데이터의 마지막 동기화 시각. 데이터 기준일(3/4) 서울 06:00. */
const MOCK_LAST_SYNC = '2026-03-03T21:00:00Z';

const DAY_MS = 86_400_000;

/** 일정 탭 리마인더 목 샘플(기준 주 2026-03-02): 매주 월 09:00 반복 1건 + 목 18:00 한 번짜리 1건. */
const MOCK_WEEK_REMINDERS: readonly ReminderRoutineRow[] = [
  {
    id: 'mock-rem-weekly',
    seq: 1,
    title: '과제 확인',
    status: 'active',
    trigger_type: 'recurring',
    run_at: null,
    rrule: 'FREQ=WEEKLY;BYDAY=MO',
    dtstart_local: '2026-03-02T09:00',
    until_at: null,
  },
  {
    id: 'mock-rem-once',
    seq: 2,
    title: '도서관 책 반납',
    status: 'active',
    trigger_type: 'once',
    run_at: '2026-03-05T18:00:00+09:00',
    rrule: null,
    dtstart_local: null,
    until_at: null,
  },
];

/** 목 시드 항목. 마감일 없는 행(undated)은 ymd·time을 생략할 수 있고, discarded는 서버 status '폐기'에 해당한다. */
export type MockSeedItem = Omit<DeadlineItem, 'ymd' | 'time'> & {
  ymd?: string;
  time?: string;
  discarded?: boolean;
};

/** 시험·QA용 대체 데이터. 없으면 기본 3/2 주 샘플. */
export interface MockData {
  seed?: MockSeedItem[];
  /** ISO 또는 null(동기화 기록 없음) */
  lastSync?: string | null;
  /** 기억 화면 데이터. 없으면 비어 있다(QA 픽스처는 qaMemories). */
  memories?: MemoryOverview;
  /** 루틴 화면 데이터. 없으면 비어 있다(QA 픽스처는 qaRoutines). */
  routines?: RoutineItem[];
  /** 일정 탭 리마인더 목 샘플. 없으면 기본 MOCK_WEEK_REMINDERS. */
  weekReminders?: readonly ReminderRoutineRow[];
  /** 서비스 상태. 없으면 켜져 있고 일시정지 아님. */
  status?: ServiceStatus;
  /** 이번 주 사용량(D-252, D-596). 없으면 보기 좋은 고정값, null이면 모름. */
  usage?: UsageWeek | null;
  /** 가짜 녹음 처리의 실제 경과 시계(ms). 없으면 Date.now. 화면 기준일(clock)과 따로다. */
  wall?: () => number;
}

/**
 * 가짜 녹음 처리 시간표(ms, 만든 뒤 경과): 올리는 중 → 확인 중 → 받아쓰는 중 n% → 정리 중 → 정리 끝.
 * 2분보다 짧은 녹음은 확인 뒤 short.
 */
export const MOCK_REC_STEPS = {
  upload: 4_000,
  verify: 8_000,
  transcribe: 30_000,
  summarize: 36_000,
};

/** 가짜 등록: 승인한 뒤 이만큼 지나면 워커가 등록한 것으로 본다(ms, 화면의 5초 읽기가 한 번은 '등록하는 중'을 본다). */
export const MOCK_REGISTER_MS = 3_000;

type MockRecording = { row: RecordingCreate; createdAt: number };

const NO_SETTINGS: MemorySettings = { deadlineLine: null, replyTone: 'haeyo' };
const UNDO_WINDOW_MS = 24 * 3600_000;
const OVERDUE_LIMIT = 3;

type StoredMockDeadline = DeadlineItem & { discarded?: boolean };

function normalizeSeed(d: MockSeedItem): StoredMockDeadline {
  if (d.undated === true || !d.ymd) {
    return { ...d, ymd: '', time: '', undated: true };
  }
  const copy: StoredMockDeadline = { ...d, ymd: d.ymd, time: d.time ?? '' };
  delete copy.undated;
  return copy;
}

function toPublicDeadline(d: StoredMockDeadline): DeadlineItem {
  const { discarded: _discarded, ...item } = d;
  return item;
}

export class MockProvider implements DataProvider {
  private deadlines: StoredMockDeadline[];
  private consent: AiConsent | null = null;
  private memories: MemoryItem[];
  private deleted: { item: MemoryItem; at: number }[] = [];
  private routines: RoutineItem[];
  private cancelled: { item: RoutineItem; at: number }[] = [];
  private recordings = new Map<string, MockRecording>();
  private lectures = new Map<string, LectureItem[]>();
  private decidedAt = new Map<string, number>();
  /** 학생이 부른 계정 카드 행(메모리 대화). 목 모드는 대화 화면에 그리지 않는다 */
  readonly loginCards: { card: SchoolLoginCard; body: string }[] = [];

  constructor(
    private readonly clock: Clock,
    private profile: Profile = { name: '김한양', department: '융합전자공학부', grade: 1 },
    private readonly data: MockData = {},
  ) {
    this.deadlines = (data.seed ?? SEED).map(normalizeSeed);
    this.memories = (data.memories?.items ?? []).map((m) => ({ ...m }));
    this.routines = (data.routines ?? []).map((r) => ({ ...r }));
  }

  now(): Date {
    return this.clock.now();
  }

  async getProfile(): Promise<Profile> {
    return this.profile;
  }

  async saveProfile(v: { department?: string; grade?: number }): Promise<void> {
    this.profile = { ...this.profile, ...v };
  }

  async startDemo(): Promise<void> {
    this.profile = { ...this.profile, demo: true };
  }

  /** 서버 RPC와 같은 코드 모양 검사(16~512자)만 한다. 아무 데도 저장하지 않는다. */
  async requestAccountDeletion(appleCode: string): Promise<void> {
    if (appleCode.length < 16 || appleCode.length > 512) throw new Error('invalid code');
  }

  async serviceStatus(): Promise<ServiceStatus> {
    return this.data.status ?? { online: true, paused: false };
  }

  async getUsageWeek(): Promise<UsageWeek | null> {
    if (this.data.usage !== undefined) return this.data.usage;
    return {
      totalUsd: 0.37,
      aiUsd: 0.2,
      kernelUsd: 0.04,
      sttUsd: 0.08,
      notesUsd: 0.05,
      sttSeconds: 38 * 60,
      webTasks: 2,
    };
  }

  async handoffTakeOver(_taskId: string): Promise<boolean> {
    return true;
  }

  async handoffTouch(_taskId: string): Promise<boolean> {
    return true;
  }

  async handoffFinish(_taskId: string): Promise<boolean> {
    return true;
  }

  /** 목 모드는 보낼 곳이 없다 */
  async sendLoginResult(
    _cardId: string,
    _result: SchoolLoginResult,
    _site?: SchoolLoginCardSite,
  ): Promise<void> {}

  async postAccountLoginCard(card: SchoolLoginCard, body: string): Promise<void> {
    const parsed = schoolLoginCardSchema.parse(card);
    if (parsed.by !== 'student' || body !== schoolLoginCardBody(parsed.site)) {
      throw new Error('login_card_invalid');
    }
    this.loginCards.push({ card: parsed, body });
  }

  async getWeek(start: string = weekStart(this.clock.now())): Promise<WeekView> {
    const inWeek = this.deadlines.filter(
      (d) =>
        !d.discarded &&
        !d.reported &&
        d.submitted !== true &&
        !d.undated &&
        d.ymd !== '' &&
        weekStart(new Date(`${d.ymd}T12:00:00+09:00`)) === start,
    );
    const sorted = [...inWeek]
      .sort((a, b) => `${a.ymd}${a.time}`.localeCompare(`${b.ymd}${b.time}`))
      .map(toPublicDeadline);
    return {
      start,
      deadlines: sorted.filter((d) => d.tag !== '변경' && d.tag !== '확인 필요'),
      changes: sorted.filter((d) => d.tag === '변경'),
      needsCheck: sorted.filter((d) => d.tag === '확인 필요'),
    };
  }

  async getWeekReminders(start: string = weekStart(this.clock.now())): Promise<WeekReminder[]> {
    const from = new Date(`${start}T00:00:00+09:00`);
    const to = new Date(from.getTime() + 7 * DAY_MS);
    return expandWeekReminders(
      this.data.weekReminders ?? MOCK_WEEK_REMINDERS,
      [],
      from.toISOString(),
      to.toISOString(),
      this.clock.now().toISOString(),
    );
  }

  async getSchedule(fromYmd: string, toYmd: string): Promise<DeadlineItem[]> {
    if (!seoulRangeBounds(fromYmd, toYmd)) return [];
    return this.deadlines
      .filter(
        (d) =>
          !d.discarded &&
          !d.reported &&
          !d.undated &&
          d.ymd !== '' &&
          d.ymd >= fromYmd &&
          d.ymd <= toYmd,
      )
      .sort((a, b) => `${a.ymd}${a.time}`.localeCompare(`${b.ymd}${b.time}`))
      .map(toPublicDeadline);
  }

  async getOverdue(): Promise<OverdueSummary> {
    const now = this.clock.now();
    const nowMs = now.getTime();
    const semStartMs = Date.parse(`${semesterStart(now)}T00:00:00+09:00`);
    const overdue: { item: StoredMockDeadline; dueMs: number }[] = [];
    for (const d of this.deadlines) {
      if (d.discarded || d.reported || d.submitted === true || d.undated || !d.ymd) continue;
      if (d.itemKind !== 'assignment' && d.itemKind !== 'discussion') continue;
      const dueMs = Date.parse(`${d.ymd}T${d.time || '23:59'}:00+09:00`);
      if (Number.isNaN(dueMs) || dueMs < semStartMs || dueMs >= nowMs) continue;
      overdue.push({ item: d, dueMs });
    }
    overdue.sort((a, b) => b.dueMs - a.dueMs || a.item.id.localeCompare(b.item.id));
    return {
      items: overdue.slice(0, OVERDUE_LIMIT).map((x) => toPublicDeadline(x.item)),
      total: overdue.length,
    };
  }

  async getUndated(): Promise<DeadlineItem[]> {
    return this.deadlines
      .filter(
        (d) =>
          !d.discarded &&
          !d.reported &&
          d.submitted !== true &&
          d.undated === true &&
          (d.itemKind === 'assignment' || d.itemKind === 'discussion'),
      )
      .map(toPublicDeadline)
      .sort((a, b) => a.title.localeCompare(b.title, 'ko'));
  }

  getScheduleReminders(fromYmd: string, toYmd: string): Promise<WeekReminder[]> {
    return collectScheduleReminders(fromYmd, toYmd, (monday) => this.getWeekReminders(monday));
  }

  async getDeadline(id: string): Promise<DeadlineItem | null> {
    const d = this.deadlines.find((x) => x.id === id);
    return d ? toPublicDeadline(d) : null;
  }

  async reportNotApplicable(id: string, reason: ReportReason): Promise<void> {
    this.mustFind(id).reported = reason;
  }

  async undoReport(id: string): Promise<void> {
    delete this.mustFind(id).reported;
  }

  async getLastSync(): Promise<string | null> {
    return this.data.lastSync === undefined ? MOCK_LAST_SYNC : this.data.lastSync;
  }

  async getAiConsent(): Promise<AiConsent | null> {
    return this.consent;
  }

  async setAiConsent(version: string | null): Promise<AiConsent | null> {
    this.consent = version ? { version, consentedAt: this.clock.now().toISOString() } : null;
    return this.consent;
  }

  async getMemories(): Promise<MemoryOverview> {
    return {
      items: this.memories.map((m) => ({ ...m })),
      settings: { ...(this.data.memories?.settings ?? NO_SETTINGS) },
    };
  }

  async deleteMemory(seq: number): Promise<void> {
    const item = this.memories.find((m) => m.seq === seq);
    if (!item) throw new Error(`없는 기억: ${seq}`);
    this.memories = this.memories.filter((m) => m !== item);
    this.deleted.push({ item, at: this.clock.now().getTime() });
  }

  async restoreMemory(seq: number): Promise<void> {
    const d = this.deleted.find(
      (x) => x.item.seq === seq && this.clock.now().getTime() - x.at <= UNDO_WINDOW_MS,
    );
    if (!d) throw new Error(`되돌릴 수 없는 기억: ${seq}`);
    this.deleted = this.deleted.filter((x) => x !== d);
    this.memories = [...this.memories, d.item];
  }

  async deleteAllMemories(): Promise<void> {
    this.memories = [];
    this.deleted = [];
  }

  async getRoutines(): Promise<RoutineItem[]> {
    return this.routines.map((r) => ({ ...r }));
  }

  /** 서버 routine_set_status_core와 같은 규칙: 24시간 안 되돌리기, 켜짐 10개 상한 */
  async setRoutineStatus(seq: number, status: RoutineSet): Promise<void> {
    const now = this.clock.now().getTime();
    const live = this.routines.find((r) => r.seq === seq);
    if (status === 'cancelled') {
      if (!live) throw new Error(`없는 루틴: ${seq}`);
      this.routines = this.routines.filter((r) => r !== live);
      this.cancelled.push({ item: live, at: now });
      return;
    }
    const gone = live ? undefined : this.cancelled.find((c) => c.item.seq === seq);
    const row = live ?? gone?.item;
    if (!row) throw new Error(`없는 루틴: ${seq}`);
    if (gone && now - gone.at > UNDO_WINDOW_MS) throw new Error(`되돌릴 수 없는 루틴: ${seq}`);
    if (status === 'active' && row.status !== 'active') {
      if (this.routines.filter((r) => r.status === 'active').length >= 10)
        throw new Error('루틴은 10개까지');
    }
    if (gone) {
      this.cancelled = this.cancelled.filter((c) => c !== gone);
      this.routines = [...this.routines, { ...gone.item, status }];
    } else {
      this.routines = this.routines.map((r) => (r === row ? { ...r, status } : r));
    }
  }

  // --- 수업 녹음(가짜 올리기: 시간이 지나며 상태가 넘어간다) ---

  private wall(): number {
    return (this.data.wall ?? Date.now)();
  }

  async getCourses(): Promise<string[]> {
    const names = this.deadlines.map((d) => d.course);
    return [...new Set(names.filter((n): n is string => !!n))].sort((a, b) =>
      a.localeCompare(b, 'ko'),
    );
  }

  async createRecording(r: RecordingCreate): Promise<void> {
    if (this.recordings.has(r.id)) throw new HttpError(409, 'recording exists');
    this.recordings.set(r.id, { row: { ...r }, createdAt: this.wall() });
  }

  async signRecordingUploads(
    id: string,
    parts: { take: number; seq: number }[],
  ): Promise<SignedPart[]> {
    if (!this.recordings.has(id)) throw new HttpError(403, 'no recording');
    return parts.map((p) => ({
      ...p,
      url: `mock://recordings/${id}/${p.take}-${p.seq}.aac?token=mock`,
      headers: {},
    }));
  }

  /** 만든 지 MOCK_REC_STEPS.upload가 지나면 조각이 모두 올라간 것으로 본다. */
  async listRecordingParts(id: string): Promise<StoredPart[]> {
    const r = this.recordings.get(id);
    if (!r || this.wall() - r.createdAt < MOCK_REC_STEPS.upload) return [];
    return r.row.parts.map((p) => ({ name: `${p.take}-${p.seq}.aac`, size: p.bytes }));
  }

  private mockRow(id: string, r: MockRecording): RecordingRow {
    const t = this.wall() - r.createdAt;
    const S = MOCK_REC_STEPS;
    const short = r.row.takes.reduce((a, k) => a + k.approx_ms, 0) < 120_000;
    let status: RecordingStatus = 'uploading';
    let progress = 0;
    if (t >= S.summarize) status = short ? 'short' : 'ready';
    else if (t >= S.transcribe) status = short ? 'short' : 'summarizing';
    else if (t >= S.verify) {
      status = short ? 'short' : 'transcribing';
      progress = short ? 0 : Math.round(((t - S.verify) / (S.transcribe - S.verify)) * 100);
    } else if (t >= S.upload) status = 'verifying';
    if (status === 'ready' || status === 'summarizing' || status === 'short') progress = 100;
    return {
      id,
      courseName: r.row.courseName,
      startedAt: r.row.startedAt,
      endedAt: r.row.endedAt,
      status,
      progress,
      errorCode: null,
    };
  }

  async getRecordings(q: { ids?: string[]; limit?: number }): Promise<RecordingRow[]> {
    const all = [
      ...MOCK_LECTURE_ROWS,
      ...[...this.recordings].map(([id, r]) => this.mockRow(id, r)),
    ];
    if (q.ids) return all.filter((r) => q.ids!.includes(r.id));
    return all.sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1)).slice(0, q.limit ?? 3);
  }

  /** 목에는 upload_* 실패가 없다. */
  async restartRecordingUpload(_id: string): Promise<boolean> {
    return false;
  }

  async setRecordingCourse(id: string, course: string | null): Promise<boolean> {
    const r = this.recordings.get(id);
    if (!r) return false;
    r.row = { ...r.row, courseName: course };
    return true;
  }

  // --- 수업 정리(가짜: 정리가 끝난 녹음마다 같은 샘플 항목이 생기고, 승인하면 잠시 뒤 등록된다) ---

  private async recordingRow(id: string): Promise<RecordingRow | null> {
    return (await this.getRecordings({ ids: [id] }))[0] ?? null;
  }

  private async lectureOf(recordingId: string): Promise<LectureItem[]> {
    let items = this.lectures.get(recordingId);
    if (!items) {
      if ((await this.recordingRow(recordingId))?.status !== 'ready') return [];
      items = mockLectureItems(recordingId);
      this.lectures.set(recordingId, items);
    }
    for (const i of items) {
      const at = this.decidedAt.get(i.id);
      if (i.status === 'approved' && at !== undefined && this.wall() - at >= MOCK_REGISTER_MS) {
        i.status = 'registered';
        i.registeredItemId = `mock-oral-${i.id}`;
        i.reminderSeq = 1;
      }
    }
    return items;
  }

  async getLectureItems(recordingId: string): Promise<LectureItem[]> {
    return (await this.lectureOf(recordingId)).map((i) => ({
      ...i,
      dateCandidates: [...i.dateCandidates],
      checks: [...i.checks],
    }));
  }

  async getLectureNotes(recordingId: string): Promise<LectureNotes | null> {
    return (await this.recordingRow(recordingId))?.status === 'ready' ? mockLectureNotes() : null;
  }

  /** 서버 lecture_item_decide와 같은 규칙: 결정은 pending에서만, 되돌리기는 등록 전(approved·ignored)만, 날짜는 후보 안에서만. */
  async decideLectureItem(id: string, decision: LectureDecision, date?: string): Promise<void> {
    await Promise.all(
      [...this.recordings.keys(), ...MOCK_LECTURE_ROWS.map((r) => r.id)].map((r) =>
        this.lectureOf(r),
      ),
    );
    const item = [...this.lectures.values()].flat().find((i) => i.id === id);
    if (!item) throw new Error(`없는 수업 항목: ${id}`);
    if (decision === 'undo') {
      if (item.status !== 'approved' && item.status !== 'ignored')
        throw new Error('되돌릴 수 없어요');
      item.status = 'pending';
      item.chosenDate = null;
      this.decidedAt.delete(id);
      return;
    }
    if (item.status !== 'pending') throw new Error('이미 정한 항목이에요');
    if (decision === 'ignore') {
      if (date) throw new Error('날짜는 등록에서만');
      item.status = 'ignored';
      return;
    }
    if (date && !item.dateCandidates.includes(date)) throw new Error('후보 날짜가 아니에요');
    const n = item.dateCandidates.length;
    if (!date && n > 1) throw new Error('날짜를 골라 주세요');
    item.chosenDate = date ?? item.dateCandidates[0] ?? null;
    item.status = 'approved';
    this.decidedAt.set(id, this.wall());
  }

  private mustFind(id: string): DeadlineItem {
    const d = this.deadlines.find((x) => x.id === id);
    if (!d) throw new Error(`없는 마감: ${id}`);
    return d;
  }
}

export type Category = 'optional' | 'required';
export type Dept = 'ee' | 'engineering';

export interface CouncilForm {
  title: string;
  dept: Dept;
  grades: number[]; // 1..4
  month: number;
  day: number;
  time: string; // HH:MM
  link: string;
  summary: string;
  category: Category;
}

export const DEFAULT_FORM: CouncilForm = {
  title: '학생회 MT 참가 신청',
  dept: 'ee',
  grades: [1],
  month: 3,
  day: 5,
  time: '23:59',
  link: 'https://forms.example.com/ee-mt-2027',
  summary: '3/13(금)~14(토) 1박 2일 · 참가비는 신청 후 안내',
  category: 'optional',
};

export const TITLE_MAX = 40;
export const SUMMARY_MAX = 60;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const GRADE_REACH: Record<number, number> = { 1: 318, 2: 290, 3: 270, 4: 240 };

export type FormErrors = Partial<Record<'title' | 'link' | 'time' | 'date' | 'grades', string>>;

export function validate(f: CouncilForm): FormErrors {
  const e: FormErrors = {};
  if (f.title.trim() === '') e.title = '제목을 적어 주세요';
  if (!/^https:\/\/\S+$/.test(f.link.trim())) e.link = 'https://로 시작하는 주소를 넣어 주세요';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(f.time)) e.time = '시각을 확인해 주세요';
  if (!isValidDate(f.month, f.day)) e.date = '날짜를 확인해 주세요';
  if (f.grades.length === 0) e.grades = '학년을 골라 주세요';
  return e;
}

export function canSubmit(f: CouncilForm): boolean {
  return Object.keys(validate(f)).length === 0;
}

function isValidDate(month: number, day: number, year = 2026): boolean {
  if (!Number.isInteger(month) || !Number.isInteger(day)) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

// 달력 계산은 전부 UTC 날짜로만 한다. 로컬 시간대나 "지금" 에 기대지 않으므로
// 서버(UTC)와 브라우저(KST)에서 결과가 같고, 자정 부근에도 하루가 밀리지 않는다.
function shift(month: number, day: number, delta: number, year = 2026) {
  const d = new Date(Date.UTC(year, month - 1, day + delta));
  return { month: d.getUTCMonth() + 1, day: d.getUTCDate(), wd: WEEKDAYS[d.getUTCDay()]! };
}

export function fmtDate(month: number, day: number, year = 2026): string {
  const s = shift(month, day, 0, year);
  return `${s.month}/${s.day}(${s.wd})`;
}

// 마감 하루 전(D-1). 마감 날짜에서 1을 빼므로 월 경계(3/1 -> 2/28)도 맞다.
export function dayBefore(month: number, day: number, year = 2026) {
  return shift(month, day, -1, year);
}

// 마감이 속한 주의 월요일(브리핑이 나가는 날).
export function briefingMonday(month: number, day: number, year = 2026) {
  const wdIndex = WEEKDAYS.indexOf(shift(month, day, 0, year).wd);
  return shift(month, day, -((wdIndex + 6) % 7), year);
}

export function estimateReach(dept: Dept, grades: number[]): number {
  const base = grades.reduce((sum, g) => sum + (GRADE_REACH[g] ?? 0), 0);
  return dept === 'engineering' ? base * 4 : base;
}

export function gradesLabel(dept: Dept, grades: number[]): string {
  const g = [...grades]
    .sort()
    .map((n) => `${n}학년`)
    .join('·');
  return `${dept === 'ee' ? '융합전자' : '공과대학'} ${g}`;
}

export interface Preview {
  kind: Category;
  lines: string[];
  note: string;
}

export function buildPreview(f: CouncilForm): Preview {
  const deadline = fmtDate(f.month, f.day);
  const target = gradesLabel(f.dept, f.grades);
  if (f.category === 'optional') {
    const mon = briefingMonday(f.month, f.day);
    const sun = shift(mon.month, mon.day, 6);
    return {
      kind: 'optional',
      lines: [
        '월요일 브리핑',
        `${mon.month}/${mon.day} – ${sun.month}/${sun.day}`,
        `선택 일정 · ${f.title} ${deadline}`,
      ],
      note: `푸시는 보내지 않아요. ${target} 학생의 ${mon.month}/${mon.day}(월) 브리핑 맨 아래 ‘선택 일정’에 들어가요.`,
    };
  }
  return {
    kind: 'required',
    lines: [`[D-1] ${f.title}`, '18:00', `${deadline} ${f.time}까지 · ${target}`, '신청 링크 ›'],
    note: '마감 하루 전 18:00에 한 번 보내요. 같은 날 다른 마감이 있으면 한 건으로 묶여요. 학생 1명당 주 5건을 넘지 않아요.',
  };
}

export function sentMessage(f: CouncilForm): string {
  if (f.category === 'optional') {
    const mon = briefingMonday(f.month, f.day);
    return `보냈어요. 운영자 확인 후 ${mon.month}/${mon.day}(월) 브리핑에 들어가요`;
  }
  return '보냈어요. 운영자 확인 후 마감 하루 전 18:00에 푸시로 가요';
}

export interface SentRow {
  title: string;
  target: string;
  sentAt: string;
  reached: number;
  opened: number;
}

export function openRate(r: { reached: number; opened: number }): number {
  return r.reached === 0 ? 0 : Math.round((r.opened / r.reached) * 100);
}

// 과목 이름에서 아이콘 모양과 색 칸(slot)을 고르는 순수 함수(D-551, 시안 B+).
// React·RN·색 값·SVG 경로를 모른다. 화면과 뒤 카드가 icon·slot 이름표만 받아 그린다.

export type CourseIconName = 'magnet' | 'zap' | 'atom' | 'sigma' | 'code' | 'book';

export type CourseSlot = 'k1' | 'k2' | 'k3' | 'k4' | 'k5' | 'k0';

export type CourseLook =
  { kind: 'none' } | { kind: 'course'; icon: CourseIconName; slot: CourseSlot };

export type CourseRule = {
  readonly keywords: readonly string[];
  readonly icon: CourseIconName;
  readonly slot: CourseSlot;
};

/**
 * 위에서 아래로 처음 맞는 규칙을 쓴다.
 * 비교 전에 모든 공백을 지우고 영문은 소문자로 바꾸므로 낱말은 소문자·공백 없음 형식만 둔다.
 * 순서 중요: '전자회로'는 회로(zap)가 전자(magnet)보다 먼저, '과목A'는 물리(atom)가 전자보다 먼저 맞는다.
 */
export const COURSE_RULES: readonly CourseRule[] = [
  { keywords: ['회로', 'circuit'], icon: 'zap', slot: 'k2' },
  { keywords: ['물리', 'physics'], icon: 'atom', slot: 'k3' },
  { keywords: ['전자', '자기', 'electro', 'magnet'], icon: 'magnet', slot: 'k1' },
  { keywords: ['미분', '적분', '수학', 'calculus', 'math'], icon: 'sigma', slot: 'k4' },
  {
    keywords: ['컴퓨팅', '컴퓨터', '프로그래밍', '코딩', 'computing', 'programming'],
    icon: 'code',
    slot: 'k5',
  },
];

const EMPTY_NAMES: ReadonlySet<string> = new Set(['', '과목 없음', '-']);

/** 과목 이름을 아이콘·색 칸으로 바꾼다. 과목이 없으면 `{ kind: 'none' }`, 못 고르면 책(`book`·`k0`). */
export function courseLook(name: string | null | undefined): CourseLook {
  if (name == null) return { kind: 'none' };
  const trimmed = name.trim();
  if (EMPTY_NAMES.has(trimmed)) return { kind: 'none' };

  const normalized = trimmed.replace(/\s+/g, '').toLowerCase();
  for (const rule of COURSE_RULES) {
    if (rule.keywords.some((kw) => normalized.includes(kw))) {
      return { kind: 'course', icon: rule.icon, slot: rule.slot };
    }
  }
  return { kind: 'course', icon: 'book', slot: 'k0' };
}

// 과목 고르기 시트(CourseSheet, D-556) 순수 모델·문구·치수 상수.
// React·RN을 모른다. recordingTokens의 값(R-b)을 그대로 쓰고 시트 전용 값만 여기에 고정한다.
import { EMPTY, ROW, type RecordingColorToken } from './recordingTokens';

export const COURSE_SHEET_COPY = {
  title: '어느 수업이에요?',
  none: '과목 없음',
  cancel: '닫기',
  failed: '과목 목록을 못 읽었어요',
} as const;

/**
 * 과목 고르기 시트 치수·색 상수.
 * recordingTokens에 있는 값(과목 칸 36·간격 12·이름 17/22 600·안내 15/21 fg2)을 그대로 참조하고,
 * 시트에만 있는 값(최소 높이 52·좌우 0·체크 20/2.4·구분선 1/48·최대 높이 비율 0.5)은 여기 고정한다.
 */
export const COURSE_SHEET = {
  row: {
    minHeight: 52,
    padX: 0,
    padY: 8,
    tile: ROW.tile,
    gap: ROW.gap,
    title: ROW.title,
    nameLines: 1,
    pressedOpacity: 0.6,
    idleOpacity: 1,
  },
  check: {
    size: 20,
    strokeWidth: 2.4,
    colorToken: 'accentText' satisfies RecordingColorToken,
  },
  sep: {
    height: 1,
    left: ROW.tile + ROW.gap,
    colorToken: 'sep' satisfies RecordingColorToken,
  },
  failed: {
    size: EMPTY.itemSub.size,
    leading: EMPTY.itemSub.leading,
    colorToken: EMPTY.itemSub.colorToken,
    marginBottom: 8,
  },
  maxListHeightRatio: 0.5,
} as const;

export interface CourseSheetRow {
  readonly key: string;
  readonly name: string | null;
  readonly label: string;
  readonly selected: boolean;
}

function normalizeCourseName(name: string | null): string | null {
  if (name === null) return null;
  const trimmed = name.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/** 맨 아래 '과목 없음' 줄(목록 읽기에 실패했을 때도 이 줄 하나로 열린다). */
export function courseSheetNoneRow(selected: string | null): CourseSheetRow {
  const picked = normalizeCourseName(selected);
  return {
    key: 'none',
    name: null,
    label: COURSE_SHEET_COPY.none,
    selected: picked === null,
  };
}

/**
 * 과목 고르기 시트 줄 목록을 만든다.
 * - 각 과목 이름은 trim하고 빈 글·중복을 제거하되 앱이 주는 순서(가나다)를 그대로 쓴다.
 * - selected가 목록에 없으면 맨 위에 더한다(기록에 없는 이름도 고를 수 있으므로).
 * - 마지막 줄은 늘 '과목 없음'(name null, selected null과 같은 상태).
 */
export function courseSheetRows(
  courses: readonly string[],
  selected: string | null,
): CourseSheetRow[] {
  const picked = normalizeCourseName(selected);
  const seen = new Set<string>();
  const names: string[] = [];

  for (const raw of courses) {
    const name = raw.trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    names.push(name);
  }

  if (picked !== null && !seen.has(picked)) {
    names.unshift(picked);
  }

  const rows: CourseSheetRow[] = names.map((name) => ({
    key: `course:${name}`,
    name,
    label: name,
    selected: picked === name,
  }));
  rows.push(courseSheetNoneRow(picked));
  return rows;
}

/** 과목 목록 스크롤 영역의 최대 높이(화면 높이의 0.5). */
export function courseSheetMaxHeight(screenHeight: number): number {
  return Math.floor(screenHeight * COURSE_SHEET.maxListHeightRatio);
}

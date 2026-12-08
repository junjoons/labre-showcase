// 과목 아이콘 그림 경로 표(D-552, 시안 B+, viewBox 24, 선 아이콘, 둥근 끝·모서리).
// 공용 components/icons.tsx는 건드리지 않고 녹음 과목 칸 전용 표를 여기 둔다.
import type { CourseIconName } from './courseIcon';

export type CourseGlyphName = CourseIconName | 'qmark';

export interface SvgCircleSpec {
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
}

export interface CoursePathSpec {
  readonly paths: readonly string[];
  readonly circles?: readonly SvgCircleSpec[];
}

export const COURSE_ICON_VIEWBOX = '0 0 24 24' as const;

export const COURSE_PATHS = {
  magnet: {
    paths: [
      'm6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15',
      'm5 8 4 4',
      'm12 15 4 4',
    ],
  },
  zap: {
    paths: [
      'M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z',
    ],
  },
  atom: {
    paths: [
      'M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5Z',
      'M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.52 4.54-6.54 9.87-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5Z',
    ],
    circles: [{ cx: 12, cy: 12, r: 1 }],
  },
  sigma: {
    paths: [
      'M18 7V5a1 1 0 0 0-1-1H6.5a.5.5 0 0 0-.4.8l4.5 6a2 2 0 0 1 0 2.4l-4.5 6a.5.5 0 0 0 .4.8H17a1 1 0 0 0 1-1v-2',
    ],
  },
  code: {
    paths: ['m16 18 6-6-6-6', 'm8 6-6 6 6 6'],
  },
  book: {
    paths: ['M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20'],
  },
  qmark: {
    paths: ['M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3', 'M12 17h.01'],
  },
} as const satisfies Record<CourseGlyphName, CoursePathSpec>;

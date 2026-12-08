import { describe, expect, it } from 'vitest';
import type { CourseIconName } from './courseIcon';
import {
  COURSE_ICON_VIEWBOX,
  COURSE_PATHS,
  type CourseGlyphName,
  type CoursePathSpec,
} from './coursePaths';

const COURSE_ICON_NAMES: readonly CourseIconName[] = [
  'magnet',
  'zap',
  'atom',
  'sigma',
  'code',
  'book',
];

const ALL_GLYPHS: readonly CourseGlyphName[] = [...COURSE_ICON_NAMES, 'qmark'];

describe('COURSE_PATHS(D-552 과목 아이콘 경로 표)', () => {
  it('viewBox는 24 격자이다', () => {
    expect(COURSE_ICON_VIEWBOX).toBe('0 0 24 24');
  });

  it('CourseIconName 여섯 개와 qmark가 모두 표에 있고 경로가 한 개 이상이다', () => {
    expect(Object.keys(COURSE_PATHS).sort()).toEqual([...ALL_GLYPHS].sort());

    for (const name of ALL_GLYPHS) {
      const spec: CoursePathSpec = COURSE_PATHS[name];
      expect(spec.paths.length, `${name} 경로 수`).toBeGreaterThanOrEqual(1);
      for (const d of spec.paths) {
        expect(d.trim().length, `${name} 빈 경로 금지`).toBeGreaterThan(0);
      }
    }
  });

  it('atom만 가운데 원(cx 12, cy 12, r 1)이 하나 있고 나머지는 원이 없다', () => {
    for (const name of ALL_GLYPHS) {
      const spec: CoursePathSpec = COURSE_PATHS[name];
      const circles = spec.circles ?? [];
      if (name === 'atom') {
        expect(circles).toEqual([{ cx: 12, cy: 12, r: 1 }]);
      } else {
        expect(circles, `${name} 원 없음`).toEqual([]);
      }
    }
  });

  it('모든 아이콘 경로 문자열이 시안 B+ 값과 글자 그대로 같다', () => {
    expect(COURSE_PATHS).toEqual({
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
    });
  });
});

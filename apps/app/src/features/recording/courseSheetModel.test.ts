import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { APP_DARK, APP_LIGHT } from '../../theme/appColors';
import {
  COURSE_SHEET,
  COURSE_SHEET_COPY,
  courseSheetMaxHeight,
  courseSheetNoneRow,
  courseSheetRows,
} from './courseSheetModel';
import { EMPTY, ROW } from './recordingTokens';
import {
  INITIAL_COURSE_CHOICES,
  startCourseChoicesLoad,
  type CourseChoices,
} from './useCourseChoices';

const read = (f: string) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('courseSheetRows(과목 고르기 시트 줄 모델)', () => {
  it('빈 목록이어도 맨 아래 과목 없음 줄이 있고 selected null이면 체크된다', () => {
    expect(courseSheetRows([], null)).toEqual([
      { key: 'none', name: null, label: '과목 없음', selected: true },
    ]);
  });

  it('앱이 주는 순서(가나다)를 그대로 유지하고 마지막에 과목 없음을 둔다', () => {
    const input = ['일반물리학및실험2', '전자기학', '회로이론'];
    expect(courseSheetRows(input, '전자기학')).toEqual([
      {
        key: 'course:일반물리학및실험2',
        name: '일반물리학및실험2',
        label: '일반물리학및실험2',
        selected: false,
      },
      { key: 'course:전자기학', name: '전자기학', label: '전자기학', selected: true },
      { key: 'course:회로이론', name: '회로이론', label: '회로이론', selected: false },
      { key: 'none', name: null, label: '과목 없음', selected: false },
    ]);
    expect(input).toEqual(['일반물리학및실험2', '전자기학', '회로이론']);
  });

  it('selected가 null이면 모든 과목이 선택 해제되고 과목 없음만 선택된다', () => {
    expect(courseSheetRows(['전자기학', '회로이론'], null)).toEqual([
      { key: 'course:전자기학', name: '전자기학', label: '전자기학', selected: false },
      { key: 'course:회로이론', name: '회로이론', label: '회로이론', selected: false },
      { key: 'none', name: null, label: '과목 없음', selected: true },
    ]);
  });

  it('앞뒤 공백을 정리하고 빈 글과 중복을 제거한다(처음 나온 순서 유지)', () => {
    expect(
      courseSheetRows(
        ['  전자기학  ', '', '   ', '회로이론', '전자기학', '\t회로이론\n', '컴퓨팅사고'],
        '  회로이론 ',
      ),
    ).toEqual([
      { key: 'course:전자기학', name: '전자기학', label: '전자기학', selected: false },
      { key: 'course:회로이론', name: '회로이론', label: '회로이론', selected: true },
      { key: 'course:컴퓨팅사고', name: '컴퓨팅사고', label: '컴퓨팅사고', selected: false },
      { key: 'none', name: null, label: '과목 없음', selected: false },
    ]);
  });

  it('selected가 공백뿐이면 null과 같이 과목 없음이 선택된다', () => {
    expect(courseSheetRows(['전자기학'], '   ')).toEqual([
      { key: 'course:전자기학', name: '전자기학', label: '전자기학', selected: false },
      { key: 'none', name: null, label: '과목 없음', selected: true },
    ]);
  });

  it('selected가 목록에 없으면 맨 위에 더하고 선택 상태로 둔다', () => {
    expect(courseSheetRows(['전자기학', '회로이론'], '  선형대수  ')).toEqual([
      { key: 'course:선형대수', name: '선형대수', label: '선형대수', selected: true },
      { key: 'course:전자기학', name: '전자기학', label: '전자기학', selected: false },
      { key: 'course:회로이론', name: '회로이론', label: '회로이론', selected: false },
      { key: 'none', name: null, label: '과목 없음', selected: false },
    ]);
  });

  it('빈 목록에 목록 밖 selected가 있으면 그 과목과 과목 없음 두 줄을 돌려준다', () => {
    expect(courseSheetRows([], '선형대수')).toEqual([
      { key: 'course:선형대수', name: '선형대수', label: '선형대수', selected: true },
      { key: 'none', name: null, label: '과목 없음', selected: false },
    ]);
  });

  it('courseSheetNoneRow는 selected가 null·빈 글일 때만 선택된다', () => {
    expect(courseSheetNoneRow(null)).toEqual({
      key: 'none',
      name: null,
      label: '과목 없음',
      selected: true,
    });
    expect(courseSheetNoneRow('  ')).toEqual({
      key: 'none',
      name: null,
      label: '과목 없음',
      selected: true,
    });
    expect(courseSheetNoneRow('전자기학')).toEqual({
      key: 'none',
      name: null,
      label: '과목 없음',
      selected: false,
    });
  });

  it('courseSheetMaxHeight는 화면 높이의 0.5를 내림해 돌려준다', () => {
    expect(courseSheetMaxHeight(844)).toBe(422);
    expect(courseSheetMaxHeight(813)).toBe(406);
  });
});

describe('COURSE_SHEET_COPY·COURSE_SHEET 상수 고정', () => {
  it('시트 문구 상수가 확정 문구와 글자 그대로 같다', () => {
    expect(COURSE_SHEET_COPY).toEqual({
      title: '어느 수업이에요?',
      none: '과목 없음',
      cancel: '닫기',
      failed: '과목 목록을 못 읽었어요',
    });
  });

  it('시트 치수·색 상수가 recordingTokens와 명세 값과 글자 그대로 같다', () => {
    expect(COURSE_SHEET).toEqual({
      row: {
        minHeight: 52,
        padX: 0,
        padY: 8,
        tile: 36,
        gap: 12,
        title: { size: 17, leading: 22, weight: '600' },
        nameLines: 1,
        pressedOpacity: 0.6,
        idleOpacity: 1,
      },
      check: {
        size: 20,
        strokeWidth: 2.4,
        colorToken: 'accentText',
      },
      sep: {
        height: 1,
        left: 48,
        colorToken: 'sep',
      },
      failed: {
        size: 15,
        leading: 21,
        colorToken: 'fg2',
        marginBottom: 8,
      },
      maxListHeightRatio: 0.5,
    });
    expect(COURSE_SHEET.row.tile).toBe(ROW.tile);
    expect(COURSE_SHEET.row.gap).toBe(ROW.gap);
    expect(COURSE_SHEET.row.title).toBe(ROW.title);
    expect(COURSE_SHEET.sep.left).toBe(ROW.tile + ROW.gap);
    expect(COURSE_SHEET.failed.size).toBe(EMPTY.itemSub.size);
    expect(COURSE_SHEET.failed.leading).toBe(EMPTY.itemSub.leading);
    expect(COURSE_SHEET.failed.colorToken).toBe(EMPTY.itemSub.colorToken);
    for (const key of [
      COURSE_SHEET.check.colorToken,
      COURSE_SHEET.sep.colorToken,
      COURSE_SHEET.failed.colorToken,
    ]) {
      expect(typeof APP_LIGHT[key]).toBe('string');
      expect(typeof APP_DARK[key]).toBe('string');
    }
  });
});

describe('useCourseChoices(data.getCourses 한 번 읽기)', () => {
  it('초기 상태는 courses [], loaded false, failed false다', () => {
    expect(INITIAL_COURSE_CHOICES).toEqual({ courses: [], loaded: false, failed: false });
  });

  it('성공하면 courses와 loaded true, failed false를 알린다', async () => {
    const onDone = vi.fn<(next: CourseChoices) => void>();
    const getCourses = vi.fn(async () => ['전자기학', '회로이론']);
    startCourseChoicesLoad(getCourses, onDone);
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(getCourses).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledWith({
      courses: ['전자기학', '회로이론'],
      loaded: true,
      failed: false,
    });
  });

  it('실패하면 courses []와 loaded true, failed true를 알린다', async () => {
    const onDone = vi.fn<(next: CourseChoices) => void>();
    startCourseChoicesLoad(async () => {
      throw new Error('network');
    }, onDone);
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(onDone).toHaveBeenCalledWith({
      courses: [],
      loaded: true,
      failed: true,
    });
  });

  it('언마운트(취소) 뒤 늦게 끝난 성공·실패 응답은 상태를 갱신하지 않는다', async () => {
    const ok = deferred<string[]>();
    const onOk = vi.fn<(next: CourseChoices) => void>();
    const cancelOk = startCourseChoicesLoad(() => ok.promise, onOk);
    cancelOk();
    ok.resolve(['전자기학']);
    await Promise.resolve();
    await Promise.resolve();
    expect(onOk).not.toHaveBeenCalled();

    const fail = deferred<string[]>();
    const onFail = vi.fn<(next: CourseChoices) => void>();
    const cancelFail = startCourseChoicesLoad(() => fail.promise, onFail);
    cancelFail();
    fail.reject(new Error('offline'));
    await Promise.resolve();
    await Promise.resolve();
    expect(onFail).not.toHaveBeenCalled();
  });

  it('useCourseChoices 훅은 useData의 data.getCourses()를 useEffect에서 한 번 읽는다', () => {
    const src = read('./useCourseChoices.ts');
    expect(src).toContain('useData');
    expect(src).toContain('data.getCourses()');
    expect(src).toContain('useEffect(');
  });
});

describe('CourseSheet 소스 읽기 규약(sheetCopy.test.ts 방식)', () => {
  it('BottomSheet(어느 수업이에요?·닫기)·CourseTile·과목 없음·실패 안내 연결을 확인한다', () => {
    const src = read('./CourseSheet.tsx');
    expect(src).toContain("from '../../components/input'");
    expect(src).toContain('<BottomSheet');
    expect(src).toContain('</BottomSheet>');
    const sheet = src.slice(src.indexOf('<BottomSheet'), src.indexOf('</BottomSheet>'));
    expect(sheet).toContain('title={COURSE_SHEET_COPY.title}');
    expect(sheet).toContain('cancelLabel={COURSE_SHEET_COPY.cancel}');
    expect(sheet).toContain('onCancel={onClose}');
    expect(sheet).not.toMatch(/actionLabel=|onAction=|secondaryLabel=/);
    expect(sheet).not.toMatch(/<Button\b/);

    // 문구 상수 연결: 어느 수업이에요? · 과목 없음 · 닫기 · 과목 목록을 못 읽었어요
    expect(COURSE_SHEET_COPY.title).toBe('어느 수업이에요?');
    expect(COURSE_SHEET_COPY.none).toBe('과목 없음');
    expect(COURSE_SHEET_COPY.cancel).toBe('닫기');
    expect(COURSE_SHEET_COPY.failed).toBe('과목 목록을 못 읽었어요');
    expect(src).toContain('courseSheetRows(courses, selected)');
    expect(src).toContain('courseSheetNoneRow(selected)');
    expect(src).toContain('COURSE_SHEET_COPY.failed');

    // 과목 칸: 밝은 시트 바탕이므로 onStage를 넘기지 않고 ROW.tile(36)을 쓴다
    expect(src).toContain("from './CourseTile'");
    expect(src).toContain('<CourseTile course={row.name} size={ROW.tile} />');
    expect(src).not.toContain('onStage');
  });

  it('줄 동작·체크·구분선·스크롤·접근성·recordingTokens 상수 사용을 확인한다', () => {
    const src = read('./CourseSheet.tsx');
    expect(src).toContain("from './recordingTokens'");
    expect(src).toContain('useCourseChoices()');
    expect(src).toContain('courseSheetMaxHeight(height)');
    expect(src).toContain('<ScrollView');
    expect(src).toContain('onPick(row.name)');
    expect(src).toContain('onClose()');
    expect(src).toContain('name="check"');
    expect(src).toContain('size={COURSE_SHEET.check.size}');
    expect(src).toContain('strokeWidth={COURSE_SHEET.check.strokeWidth}');
    expect(src).toContain('color={colors[COURSE_SHEET.check.colorToken]}');
    expect(src).toContain('height: COURSE_SHEET.sep.height');
    expect(src).toContain('marginLeft: COURSE_SHEET.sep.left');
    expect(src).toContain('accessibilityRole="button"');
    expect(src).toContain('accessibilityLabel={row.label}');
    expect(src).toContain('accessibilityState={{ selected: row.selected }}');
    expect(src).toContain('numberOfLines={COURSE_SHEET.row.nameLines}');
  });
});

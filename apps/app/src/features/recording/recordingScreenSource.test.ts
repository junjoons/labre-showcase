// D-560: 녹음 화면 뼈대(Shell)와 아래 버튼(확정 시안 B+) 소스 읽기 규약(components/sheetCopy.test.ts와 같은 방식).
// 렌더러가 없는 vitest 환경에서 RecordingScreen.tsx·recordingView.ts·recordingTokens.ts의 상수 연결과 리터럴 금지를 고정한다.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { RADIUS } from '../../theme/tokens';
import { TYPE_SCALE } from '../../theme/textStyle';
import { NONE_TILE, STAGE_COURSE_COLORS, TILE_SIZES, TILE_STROKE } from './courseTokens';
import { overviewBars } from './levelSeries';
import { BP_DONE_ID } from './qaBpScene';
import { heroSubOf, LIST_LIMIT, listRowOf, savedCardOf, visibleRows } from './recordingListModel';
import { REC_SETTINGS, type Manifest } from './recordingModel';
import { EMPTY_MARK_HINT } from './recordingStage';
import { DOCK, EMPTY, HERO, PILL, ROW, SAVED, STAGE, TITLE } from './recordingTokens';
import {
  CONTROL_LABEL,
  controlsOf,
  headerLine,
  IDLE_HINT,
  recentRow,
  SCREEN_TITLE,
} from './recordingView';

const read = (f: string) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');
const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');

describe('RecordingScreen 소스 읽기 규약(D-560 확정 시안 B+)', () => {
  const screenSrc = read('./RecordingScreen.tsx');
  const screenCode = stripComments(screenSrc);
  const viewSrc = read('./recordingView.ts');

  it('recordingTokens의 TITLE·DOCK을 import하고 32·84·62·58·30 등 치수 리터럴을 직접 쓰지 않는다', () => {
    expect(screenSrc).toMatch(/import\s*\{[^}]*\bDOCK\b[^}]*\}\s*from\s*'\.\/recordingTokens'/);
    expect(screenSrc).toMatch(/import\s*\{[^}]*\bTITLE\b[^}]*\}\s*from\s*'\.\/recordingTokens'/);

    // 32·38·84·62·58·30·112·260 정수 리터럴 직접 사용 금지(소수 0.32 등은 제외)
    for (const n of ['32', '38', '84', '62', '58', '30', '112', '260']) {
      expect(screenCode).not.toMatch(new RegExp(`(?<![.\\w])${n}(?![.\\w])`));
    }

    // TITLE·DOCK 토큰 참조
    for (const ref of [
      'TITLE.size',
      'TITLE.leading',
      'TITLE.weight',
      'TITLE.tracking',
      'DOCK.main',
      'DOCK.core',
      'DOCK.stopCore',
      'DOCK.stopRadius',
      'DOCK.side',
      'DOCK.labelGap',
      'DOCK.label.size',
      'DOCK.label.weight',
      'DOCK.label.leading',
      'DOCK.slotWidth',
      'DOCK.morphMs',
      'DOCK.morphBezier',
      'DOCK.pressScale',
      'DOCK.coreGradient',
      'DOCK.coreShadow.offsetY',
      'DOCK.coreShadow.radius',
    ]) {
      expect(screenCode).toContain(ref);
    }
  });

  it('제목은 SCREEN_TITLE(수업 녹음) + TITLE 토큰 + 최대 1.3배 + 좌우 20·위 6이고, 대기·녹음 중에는 상태 줄을 안 그린다', () => {
    expect(SCREEN_TITLE).toBe('수업 녹음');
    expect(screenCode).toContain('{SCREEN_TITLE}');
    expect(screenCode).toContain('paddingHorizontal: 20, paddingTop: 6');
    expect(screenCode).toContain('maxFontSizeMultiplier={1.3}');
    expect(screenCode).toContain('letterSpacing: TITLE.size * TITLE.tracking');

    // 대기·녹음 중에는 headerLine(null)과 '녹음 대기 중' 글을 화면에서 쓰지 않는다
    expect(screenSrc).not.toContain('headerLine(null)');
    expect(screenSrc).not.toContain('녹음 대기 중');

    // headerLine 호출은 끊긴 녹음(RecordingInterrupted) 한 곳만 남긴다
    const calls = screenCode.match(/\bheaderLine\s*\(/g) ?? [];
    expect(calls).toHaveLength(1);
    const interrupted = screenCode.slice(
      screenCode.indexOf('function RecordingInterrupted('),
      screenCode.indexOf('function RecDot('),
    );
    expect(interrupted).toContain('status={headerLine(rec)}');
    expect(interrupted).toContain('tray');

    // recordingView의 기존 순수 함수·상수는 지우지 않는다
    expect(typeof headerLine).toBe('function');
    expect(typeof recentRow).toBe('function');
    expect(IDLE_HINT.length).toBeGreaterThan(0);
  });

  it('아래 조작: round 조작은 유리 받침을 없애고 pair(끊긴 녹음)만 받침을 둔다. BottomEdge와 TAB_BAR_CLEARANCE + 4 유지', () => {
    const shell = screenCode.slice(
      screenCode.indexOf('function Shell('),
      screenCode.indexOf('function DockLabel('),
    );
    expect(shell).toContain('<BottomEdge overlayHeight={dockH} />');
    expect(shell).toContain('paddingBottom: TAB_BAR_CLEARANCE + 4');
    expect(shell).toMatch(/\{tray\s*\?\s*\(\s*<Glass/);

    const main = screenCode.slice(
      screenCode.indexOf('function RecordingMain('),
      screenCode.indexOf('function RecordingIdleBody('),
    );
    expect(main).toContain('<RoundControls');
    expect(main).not.toMatch(/<Shell[^>]*\btray\b/);
  });

  it('가운데 버튼: 공용 Glass(interactive) + react-native-svg LinearGradient + 그림자 + 위쪽 1px 선 + 0.26초 모핑 + 동작 줄이기 + 0.95배 눌림', () => {
    expect(screenCode).toMatch(
      /import\s+Svg,\s*\{[^}]*\bLinearGradient\b[^}]*\}\s*from\s*'react-native-svg'/,
    );
    const mainBtn = screenCode.slice(
      screenCode.indexOf('function MainButton('),
      screenCode.indexOf('function SideButton('),
    );
    expect(mainBtn).toContain('<Glass');
    expect(mainBtn).toContain('interactive');
    expect(mainBtn).toContain('width: DOCK.main');
    expect(mainBtn).toContain('height: DOCK.main');
    expect(mainBtn).toContain('DOCK.coreGradient[scheme]');
    expect(mainBtn).toContain('<LinearGradient');
    expect(mainBtn).toContain('DOCK.coreShadow.offsetY');
    expect(mainBtn).toContain('DOCK.coreShadow.radius');
    expect(mainBtn).toContain('CORE_HIGHLIGHT[scheme]');
    expect(screenCode).toContain("'rgba(255,255,255,0.32)'");
    expect(screenCode).toContain("'rgba(255,255,255,0.28)'");
    expect(mainBtn).toContain('useReduceMotion()');
    expect(mainBtn).toContain('duration: DOCK.morphMs');
    expect(mainBtn).toContain('easing: MORPH_EASING');
    expect(screenCode).toContain('ReEasing.bezier(MORPH_X1, MORPH_Y1, MORPH_X2, MORPH_Y2)');
    expect(mainBtn).toContain('DOCK.pressScale');
    expect(screenCode).toContain('const PRESS_MS = 150;');
    expect(mainBtn).toContain('accessibilityLabel={CONTROL_LABEL[control]}');
    expect(mainBtn).toContain('<DockLabel text={CONTROL_LABEL[control]} />');
  });

  it('옆 버튼: 지름 58(DOCK.side) fill 원, 아이콘(막대 22·네모 20 r5·깃발 22 선 2) fg, 세로 가운데(DOCK.main), 슬롯 112, 눌림 0.7', () => {
    const sideBtn = screenCode.slice(
      screenCode.indexOf('function SideButton('),
      screenCode.indexOf('function RoundControls('),
    );
    expect(sideBtn).toContain('height: DOCK.main');
    expect(sideBtn).toContain('width: DOCK.side');
    expect(sideBtn).toContain('height: DOCK.side');
    expect(sideBtn).toContain('backgroundColor: colors.fill');
    expect(sideBtn).toContain('SIDE_PRESSED_OPACITY');
    expect(screenCode).toContain('const SIDE_PRESSED_OPACITY = 0.7;');
    expect(sideBtn).toContain('height: 22, borderRadius: 2, backgroundColor: colors.fg');
    expect(sideBtn).toContain('width: 20, height: 20, borderRadius: 5, backgroundColor: colors.fg');
    expect(sideBtn).toContain('<Icon name="flag" size={22} color={colors.fg} strokeWidth={2} />');
    expect(sideBtn).toContain('accessibilityLabel={CONTROL_LABEL[control]}');
    expect(sideBtn).toContain('<DockLabel text={CONTROL_LABEL[control]} />');

    const dockLabel = screenCode.slice(
      screenCode.indexOf('function DockLabel('),
      screenCode.indexOf('function MainButton('),
    );
    expect(dockLabel).toContain('numberOfLines={2}');
    expect(dockLabel).toContain('marginTop: DOCK.labelGap');
    expect(dockLabel).toContain('fontSize: DOCK.label.size');
    expect(dockLabel).toContain('fontWeight: DOCK.label.weight');
    expect(dockLabel).toContain('lineHeight: DOCK.label.leading');
    expect(dockLabel).toContain('color: colors.fg2');
    expect(dockLabel).toContain('maxWidth: DOCK.slotWidth');
  });

  it('버튼 이름 여섯(녹음 시작·수업 끝·일시정지·다시 녹음·끝내기·중요 표시)이 그대로다(Flows.swift 호환)', () => {
    const required = [
      ['record', '녹음 시작'],
      ['stop', '수업 끝'],
      ['pause', '일시정지'],
      ['resume', '다시 녹음'],
      ['end', '끝내기'],
      ['mark', '중요 표시'],
    ] as const;
    for (const [key, label] of required) {
      expect(CONTROL_LABEL[key]).toBe(label);
      expect(viewSrc).toContain(label);
    }
    expect(controlsOf(null)).toEqual({ kind: 'round', left: null, main: 'record', right: null });
    expect(controlsOf('recording')).toEqual({
      kind: 'round',
      left: 'pause',
      main: 'stop',
      right: 'mark',
    });
    expect(controlsOf('paused')).toEqual({
      kind: 'round',
      left: 'end',
      main: 'resume',
      right: 'mark',
    });
  });

  it('확정 시안 B+ 값 표(제목·버튼·글자·색)가 화면이 읽는 상수와 일치한다', () => {
    expect(TITLE).toEqual({
      size: 32,
      leading: 38,
      weight: '700',
      tracking: -0.02,
    });
    expect(TITLE.size * TITLE.tracking).toBeCloseTo(-0.64, 5);
    expect(TYPE_SCALE.largeTitle.maxScale).toBe(1.3);

    expect(DOCK).toEqual({
      main: 84,
      core: 62,
      stopCore: 30,
      stopRadius: 9,
      side: 58,
      sideLift: 13,
      labelGap: 8,
      label: { size: 14, weight: '500', leading: 18 },
      slotWidth: 112,
      morphMs: 260,
      morphBezier: [0.2, 0.8, 0.2, 1],
      pressScale: 0.95,
      coreGradient: {
        light: ['#D9382C', '#B0201A'],
        dark: ['#FF5E52', '#DE3328'],
      },
      coreShadow: {
        offsetY: 6,
        radius: 14,
      },
    });
    expect((DOCK.main - DOCK.side) / 2).toBe(DOCK.sideLift);
  });
});

describe('RecordingActive 검은 무대 소스 읽기 규약(D-561 확정 시안 B+)', () => {
  const screenSrc = read('./RecordingScreen.tsx');
  const screenCode = stripComments(screenSrc);
  const waveSrc = read('./StageWave.tsx');
  const waveCode = stripComments(waveSrc);
  const trackSrc = read('./StageTrack.tsx');
  const trackCode = stripComments(trackSrc);
  const stageModelSrc = read('./recordingStage.ts');
  const partsSrc = read('./recordingParts.tsx');
  const courseSheetSrc = read('./CourseSheet.tsx');

  const stageGlowCode = screenCode.slice(
    screenCode.indexOf('function StageGlow('),
    screenCode.indexOf('function RecordingActive('),
  );
  const activeCode = screenCode.slice(
    screenCode.indexOf('function RecordingActive('),
    screenCode.indexOf('function ConsentLines('),
  );

  it('RecordingActive·StageWave·StageTrack은 recordingTokens·recordingStage·CourseTile·CourseSheet·useLiveLevels를 조립한다', () => {
    expect(screenSrc).toMatch(/import\s*\{[^}]*\bSTAGE\b[^}]*\}\s*from\s*'\.\/recordingTokens'/);
    expect(screenSrc).toMatch(
      /import\s*\{[^}]*\bEMPTY_MARK_HINT\b[^}]*\bmarkChips\b[^}]*\bstageHeader\b[^}]*\}\s*from\s*'\.\/recordingStage'/,
    );
    expect(screenSrc).toMatch(/import\s*\{[^}]*\bCourseTile\b[^}]*\}\s*from\s*'\.\/CourseTile'/);
    expect(screenSrc).toMatch(/import\s*\{[^}]*\bCourseSheet\b[^}]*\}\s*from\s*'\.\/CourseSheet'/);
    expect(screenSrc).toMatch(/import\s*\{[^}]*\bStageWave\b[^}]*\}\s*from\s*'\.\/StageWave'/);
    expect(screenSrc).toMatch(/import\s*\{[^}]*\bStageTrack\b[^}]*\}\s*from\s*'\.\/StageTrack'/);
    expect(screenSrc).toMatch(/import\s*\{[^}]*\bTILE_SIZES\b[^}]*\}\s*from\s*'\.\/courseTokens'/);

    // useLiveLevels는 StageWave 안에서만 구독한다(0.125초 파형 갱신이 무대 전체를 다시 그리지 않게 격리)
    expect(screenCode).not.toContain('useLiveLevels');
    expect(waveSrc).toMatch(
      /import\s*\{[^}]*\buseLiveLevels\b[^}]*\}\s*from\s*'\.\/useLiveLevels'/,
    );
    expect(waveCode).toContain('useLiveLevels()');
    expect(waveSrc).toMatch(
      /import\s*\{[^}]*\bliveWave\b[^}]*\bwavePins\b[^}]*\}\s*from\s*'\.\/recordingStage'/,
    );
    expect(waveSrc).toMatch(/import\s*\{[^}]*\bSTAGE\b[^}]*\}\s*from\s*'\.\/recordingTokens'/);

    expect(trackSrc).toMatch(
      /import\s*\{[^}]*\btrackDots\b[^}]*\btrackLabels\b[^}]*\}\s*from\s*'\.\/recordingStage'/,
    );
    expect(trackSrc).toMatch(/import\s*\{[^}]*\bSTAGE\b[^}]*\}\s*from\s*'\.\/recordingTokens'/);

    // CourseSheet는 useCourseChoices로 과목 목록을 읽고, RecordingActive가 setLiveCourse로 저장한다
    expect(courseSheetSrc).toContain('useCourseChoices()');
    expect(activeCode).toContain('stageHeader(rec, elapsedMs, input)');
    expect(activeCode).toContain('markChips(rec, fit.chipsMax)');
    expect(activeCode).toContain('stageFit(stageH)');
    for (const ref of [
      'fit.timerSize',
      'fit.timerLeading',
      'fit.chipsMarginTop',
      'fit.waveH',
      'fit.trackMarginTop',
    ]) {
      expect(activeCode).toContain(ref);
    }
    expect(activeCode).toContain('EMPTY_MARK_HINT');
    expect(activeCode).toContain('<CourseTile');
    expect(activeCode).toContain('<CourseSheet');
    expect(activeCode).toContain('onPick={setLiveCourse}');
    expect(activeCode).toContain('<StageWave');
    expect(activeCode).toContain('<StageTrack');
  });

  it('무대·파형·트랙 코드에 84·92·38·5.5 등 치수·색 리터럴을 직접 쓰지 않는다', () => {
    const stageOnlyCode = `${stageGlowCode}\n${activeCode}\n${waveCode}\n${trackCode}`;

    // 치수 리터럴 금지
    for (const n of [
      '84',
      '92',
      '38',
      '58',
      '22',
      '18',
      '16',
      '168',
      '560',
      '420',
      '2800',
      '5.5',
      '1.5',
      '1.4',
      '6.4',
      '32',
      '11',
      '20',
      '12',
      '9',
      '44',
      '0.42',
    ]) {
      expect(stageOnlyCode).not.toMatch(new RegExp(`(?<![.\\w])${n}(?![.\\w])`));
    }

    // 색 리터럴 금지(모두 STAGE 토큰에서 읽는다)
    for (const color of [
      '#141417',
      '#1C1C1E',
      '#FF8A80',
      '#CACAD1',
      '#A2A2AA',
      '#F5F5F7',
      'rgba(255,69,58,0.34)',
      'rgba(255,255,255,0.45)',
      'rgba(255,255,255,0.09)',
      'rgba(255,255,255,0.1)',
      'rgba(255,255,255,0.16)',
      'rgba(255,255,255,0.34)',
      'rgba(255,255,255,0.38)',
      'rgba(255,255,255,0.3)',
      'rgba(255,255,255,0.5)',
    ]) {
      expect(stageOnlyCode).not.toContain(color);
    }

    // STAGE 토큰 참조 확인
    for (const ref of [
      'STAGE.inset',
      'STAGE.radius',
      'STAGE.ink[scheme]',
      'STAGE.pad.top',
      'STAGE.pad.x',
      'STAGE.pad.bottom',
      'STAGE.topRow.top',
      'STAGE.topRow.left',
      'STAGE.topRow.right',
      'STAGE.glow.color',
      'STAGE.glow.w',
      'STAGE.glow.h',
      'STAGE.glow.topPct',
      'STAGE.glow.breathMs',
      'STAGE.timer.weight',
      'STAGE.timer.color',
      'STAGE.timer.pausedColor',
      'STAGE.sub.size',
      'STAGE.sub.leading',
      'STAGE.sub.color',
      'STAGE.sub.marginTop',
      'STAGE.reason.size',
      'STAGE.reason.leading',
      'STAGE.reason.color',
      'STAGE.reason.marginTop',
      'STAGE.live.size',
      'STAGE.live.weight',
      'STAGE.live.color',
      'STAGE.live.pausedColor',
      'STAGE.live.dot',
      'STAGE.live.dotPausedColor',
      'STAGE.live.gap',
      'STAGE.shadow.light.offsetY',
      'STAGE.shadow.light.radius',
      'STAGE.shadow.light.color',
      'STAGE.shadow.light.opacity',
      'STAGE.shadow.darkBorder.width',
      'STAGE.shadow.darkBorder.color',
      'STAGE.chips.gap',
      'STAGE.chips.h',
      'STAGE.chips.padX',
      'STAGE.chips.bg',
      'STAGE.chips.size',
      'STAGE.chips.color',
      'STAGE.chips.flag',
      'STAGE.chips.flagColor',
      'STAGE.hint.size',
      'STAGE.hint.leading',
      'STAGE.hint.color',
      'STAGE.hint.marginTop',
      'STAGE.courseChip.h',
      'STAGE.courseChip.padL',
      'STAGE.courseChip.padR',
      'STAGE.courseChip.gap',
      'STAGE.courseChip.bg',
      'STAGE.courseChip.size',
      'STAGE.courseChip.weight',
      'STAGE.courseChip.color',
      'STAGE.courseChip.noneColor',
      'STAGE.courseChip.nameMax',
      'STAGE.courseChip.chev',
      'STAGE.courseChip.chevStroke',
      'STAGE.courseChip.chevColor',
      'STAGE.courseChip.hitSlop',
    ]) {
      expect(screenCode).toContain(ref);
    }
  });

  it('무대 틀·빛·위 줄·타이머·파형·트랙·표시 칩과 접근성·레거시 제거 규칙을 지킨다', () => {
    // 1 무대 틀: 제목과 간격 12, 아래 조작 위 34, 유리가 아님, 무대 안만 세로 스크롤
    const shell = screenCode.slice(
      screenCode.indexOf('function Shell('),
      screenCode.indexOf('function DockLabel('),
    );
    expect(shell).toContain('paddingHorizontal: STAGE.inset');
    expect(shell).toContain('paddingTop: STAGE.inset');
    expect(shell).toContain('paddingBottom: dockH + STAGE_DOCK_GAP');
    expect(screenCode).toContain('const STAGE_DOCK_GAP = 34;');
    expect(activeCode).toContain('<ScrollView');
    expect(activeCode).not.toContain('<Glass');

    // 2 빛: RadialGradient 한 장, 멈춤 시 꺼짐, 동작 줄이기 0.85 정지, 0.92↔1.04 · 0.7↔1
    expect(stageGlowCode).toContain('<RadialGradient');
    expect(stageGlowCode).toContain('if (!live) return null;');
    expect(screenCode).toContain('const GLOW_SCALE_MIN = 0.92;');
    expect(screenCode).toContain('const GLOW_SCALE_MAX = 1.04;');
    expect(screenCode).toContain('const GLOW_OPACITY_MIN = 0.7;');
    expect(screenCode).toContain('const GLOW_OPACITY_MAX = 1;');
    expect(screenCode).toContain('const GLOW_OPACITY_REDUCED = 0.85;');

    // 3 무대 위 줄: 과목 칩(onStage·TILE_SIZES.chip·접근성 라벨·CourseSheet) + 상태 글(role="status")
    expect(activeCode).toContain(
      '<CourseTile course={liveCourse} size={TILE_SIZES.chip} onStage />',
    );
    expect(activeCode).toContain('`과목 ${liveCourse}, 바꾸기`');
    expect(activeCode).toContain("'과목 고르지 않음, 바꾸기'");
    expect(activeCode).toContain('name="chevron-down"');
    expect(activeCode).toContain('role="status"');

    // 4 가운데: 타이머(tabular·녹음 시간 낭독)·시작 줄·멈춤 사유·3시간 30분 경고(LONG_NOTICE)
    expect(activeCode).toContain('accessibilityLabel={`녹음 시간 ${header.timer}`}');
    expect(activeCode).toContain('header.sub');
    expect(activeCode).toContain('header.reason');
    expect(activeCode).toContain('<Notice tone={LONG_NOTICE.tone} text={LONG_NOTICE.text} />');

    // 5 파형(StageWave): 폭 = 화면 폭 - 24 - 40, null이면 안 그림, 낭독 숨김, 모든 STAGE.wave 토큰 참조
    expect(waveCode).toContain('windowWidth - STAGE.inset * 2 - STAGE.pad.x * 2');
    expect(waveCode).toContain('if (!wave) return null;');
    expect(waveCode).toContain('accessibilityElementsHidden');
    expect(waveCode).toContain('importantForAccessibility="no-hide-descendants"');
    for (const ref of [
      'STAGE.wave.marginTop',
      'STAGE.wave.bar',
      'STAGE.wave.barRadius',
      'STAGE.wave.dotRadius',
      'STAGE.wave.past',
      'STAGE.wave.pausedPast',
      'STAGE.wave.future',
      'STAGE.wave.playhead.stroke',
      'STAGE.wave.playhead.color',
      'STAGE.wave.playhead.paused',
      'STAGE.wave.playhead.headRadius',
      'STAGE.wave.pin.line',
      'STAGE.wave.pin.flag',
      'STAGE.wave.pin.w',
      'STAGE.wave.pin.h',
    ]) {
      expect(waveCode).toContain(ref);
    }

    // 6 수업 위 선(StageTrack): trackDots·trackLabels·무대 바탕 링·낭독 라벨
    expect(trackCode).toContain('trackDots(marksMs, elapsedMs)');
    expect(trackCode).toContain('trackLabels(rec)');
    expect(trackCode).toContain('`지금까지의 수업에서 중요 표시 ${dots.length}개 자리`');
    for (const ref of [
      'STAGE.track.marginTop',
      'STAGE.track.h',
      'STAGE.track.radius',
      'STAGE.track.bg',
      'STAGE.track.fill',
      'STAGE.track.dot',
      'STAGE.track.dotRing',
      'STAGE.track.dotTop',
      'STAGE.track.dotColor',
      'STAGE.track.label.size',
      'STAGE.track.label.leading',
      'STAGE.track.label.color',
      'STAGE.track.label.nowColor',
      'STAGE.track.label.marginTop',
      'STAGE.ink[scheme]',
    ]) {
      expect(trackCode).toContain(ref);
    }

    // 7 표시 칩·빈 안내 & 이전 LevelMeter·'중요 표시 N개'·StatusChip 미사용(StatusChip 정의는 유지)
    expect(activeCode).toContain('RADIUS.capsule');
    expect(screenCode).toContain('const CHIP_FLAG_GAP = 6;');
    expect(screenCode).toContain('const CHIP_FLAG_STROKE = 2;');
    expect(screenCode).not.toContain('LevelMeter');
    expect(screenCode).not.toContain('StatusChip');
    expect(screenCode).not.toContain('GlassChip');
    expect(screenCode).not.toContain('중요 표시 ${');
    expect(partsSrc).toContain('export function StatusChip(');
  });

  it('필수 문구 다섯(녹음 중·일시정지·과목 고르기·지금·중요한 순간에 깃발을 누르면 정리할 때 먼저 봐요)이 소스에 그대로 있다', () => {
    expect(stageModelSrc).toContain("'녹음 중'");
    expect(stageModelSrc).toContain("'일시정지'");
    expect(stageModelSrc).toContain("'녹음이 멈췄어요'");
    expect(stageModelSrc).toContain("'지금'");
    expect(stageModelSrc).toContain('중요한 순간에 깃발을 누르면 정리할 때 먼저 봐요');
    expect(EMPTY_MARK_HINT).toBe('중요한 순간에 깃발을 누르면 정리할 때 먼저 봐요');
    expect(screenSrc).toContain("'과목 고르기'");
  });

  it('동작 보존: pause/resume → togglePause, mark → mark, stop·end → end 뒤 /record-done 이동, 끊김 → continueRecovered', () => {
    const main = screenCode.slice(
      screenCode.indexOf('function RecordingMain('),
      screenCode.indexOf('function RecordingIdleBody('),
    );
    expect(main).toMatch(/if\s*\(k === 'record'\)\s*onRecord\(\)/);
    expect(main).toMatch(/else if\s*\(k === 'pause' \|\| k === 'resume'\)\s*togglePause\(\)/);
    expect(main).toMatch(/else if\s*\(k === 'mark'\)\s*mark\(\)/);
    expect(main).toMatch(/else\s*void end\(\)\.then\(goDone\)/);
    expect(screenCode).toContain("if (saved) router.push('/record-done')");

    const interrupted = screenCode.slice(
      screenCode.indexOf('function RecordingInterrupted('),
      screenCode.indexOf('function RecDot('),
    );
    expect(interrupted).toContain('continueRecovered()');
    expect(interrupted).toContain("k === 'continue' ? void resume() : void end().then(goDone)");
  });

  it('확정 시안 B+ 무대 값 표(STAGE·과목 칸·모서리)가 화면 코드의 상수와 같다', () => {
    expect(RADIUS.capsule).toBe(999);
    expect(TILE_SIZES.chip).toBe(30);
    expect(NONE_TILE.stage).toEqual({ border: '#8E8E96', fg: '#A2A2AA' });
    expect(STAGE_COURSE_COLORS.k1).toEqual({ fg: '#66C9D6', bg: 'rgba(80,200,215,0.17)' });
    expect(STAGE).toEqual({
      inset: 12,
      radius: 38,
      ink: { light: '#141417', dark: '#1C1C1E' },
      pad: { top: 58, x: 20, bottom: 22 },
      topRow: { top: 18, left: 16, right: 22 },
      glow: { color: 'rgba(255,69,58,0.34)', w: 560, h: 420, topPct: -34, breathMs: 2800 },
      timer: {
        size: 84,
        leading: 92,
        weight: '200',
        color: '#FFFFFF',
        pausedColor: 'rgba(255,255,255,0.45)',
      },
      sub: { size: 14, leading: 20, color: '#A2A2AA', marginTop: 2 },
      reason: { size: 15, leading: 21, color: '#CACAD1', marginTop: 6 },
      live: {
        size: 15,
        weight: '700',
        color: '#FF8A80',
        pausedColor: '#CACAD1',
        dot: 9,
        dotPausedColor: '#A2A2AA',
        gap: 7,
      },
      shadow: {
        light: { offsetY: 22, radius: 44, color: '#000000', opacity: 0.42 },
        darkBorder: { width: 1, color: 'rgba(255,255,255,0.09)' },
      },
      wave: {
        h: 84,
        step: 5.5,
        bar: 3,
        barRadius: 1.5,
        minBar: 3,
        top: 16,
        ampPad: 4,
        playheadAt: 0.7,
        dotRadius: 1.4,
        past: '#FF8A80',
        pausedPast: 'rgba(255,255,255,0.38)',
        future: 'rgba(255,255,255,0.3)',
        playhead: {
          stroke: 2,
          color: '#FF8A80',
          paused: 'rgba(255,255,255,0.5)',
          headRadius: 4,
        },
        pin: {
          line: 'rgba(255,255,255,0.3)',
          flag: '#FF8A80',
          w: 8,
          h: 6.4,
        },
        marginTop: 18,
      },
      track: {
        marginTop: 20,
        h: 4,
        radius: 2,
        bg: 'rgba(255,255,255,0.16)',
        fill: 'rgba(255,255,255,0.34)',
        dot: 12,
        dotRing: 2,
        dotTop: -4,
        dotColor: '#FF8A80',
        label: {
          size: 14,
          leading: 18,
          color: '#A2A2AA',
          nowColor: '#F5F5F7',
          marginTop: 9,
        },
      },
      chips: {
        marginTop: 18,
        gap: 8,
        h: 32,
        padX: 11,
        bg: 'rgba(255,255,255,0.1)',
        size: 14,
        color: '#F5F5F7',
        flag: 14,
        flagColor: '#FF8A80',
        max: 4,
      },
      hint: { size: 15, leading: 21, color: '#CACAD1', marginTop: 16 },
      courseChip: {
        h: 38,
        padL: 4,
        padR: 10,
        gap: 8,
        bg: 'rgba(255,255,255,0.09)',
        size: 15,
        weight: '600',
        color: '#F5F5F7',
        noneColor: '#CACAD1',
        nameMax: 168,
        chev: 16,
        chevStroke: 2.2,
        chevColor: '#A2A2AA',
        hitSlop: 3,
      },
    });
  });
});

describe('RecordingIdle 대기 화면 소스 읽기 규약(D-562 확정 시안 B+)', () => {
  const screenSrc = read('./RecordingScreen.tsx');
  const screenCode = stripComments(screenSrc);
  const contextSrc = read('./RecordingContext.tsx');
  const contextCode = stripComments(contextSrc);
  const heroSrc = read('./RecordingHero.tsx');
  const heroCode = stripComments(heroSrc);
  const rowSrc = read('./RecordingListRow.tsx');
  const rowCode = stripComments(rowSrc);
  const emptySrc = read('./RecordingEmpty.tsx');
  const emptyCode = stripComments(emptySrc);

  const idleBodyCode = screenCode.slice(
    screenCode.indexOf('function RecordingIdleBody('),
    screenCode.indexOf('function RecordingInterrupted('),
  );
  const heroFnCode = heroCode.slice(heroCode.indexOf('export function RecordingHero('));
  const rowFnCode = rowCode.slice(rowCode.indexOf('export function RecordingListRow('));

  it('대기 화면에서 최근 녹음 머리·IDLE_HINT·녹음 대기 중·가운데 마이크 그림을 없애고 B+ 부품을 조립한다', () => {
    expect(screenCode).not.toContain('최근 녹음');
    expect(screenCode).not.toContain('IDLE_HINT');
    expect(screenCode).not.toContain('녹음 대기 중');
    expect(screenCode).not.toContain('name="mic"');
    expect(screenCode).not.toContain('RecentCard');
    expect(emptyCode).not.toContain('name="mic"');

    expect(screenSrc).toMatch(
      /import\s*\{[^}]*\bRecordingHero\b[^}]*\}\s*from\s*'\.\/RecordingHero'/,
    );
    expect(screenSrc).toMatch(
      /import\s*\{[^}]*\bRecordingListRow\b[^}]*\}\s*from\s*'\.\/RecordingListRow'/,
    );
    expect(screenSrc).toMatch(
      /import\s*\{[^}]*\bRecordingEmpty\b[^}]*\}\s*from\s*'\.\/RecordingEmpty'/,
    );
    expect(screenSrc).toMatch(/import\s*\{[^}]*\bROW\b[^}]*\}\s*from\s*'\.\/recordingTokens'/);

    expect(idleBodyCode).toContain('useRecordingRows');
    expect(idleBodyCode).toContain('<RecordingHero');
    expect(idleBodyCode).toContain('<RecordingListRow');
    expect(idleBodyCode).toContain('<RecordingEmpty');
    expect(idleBodyCode).toContain('marginTop: ROW.listTop');
    expect(idleBodyCode).toContain('showSeparator={i > 0}');
    expect(idleBodyCode).toContain('LOW_SPACE_NOTICE');
    expect(idleBodyCode).toContain('{errNode}');
    expect(idleBodyCode).toContain('retryUpload(');
    expect(idleBodyCode).toContain('.then(refresh)');

    // RecordingContext.recent()가 visibleRows(LIST_LIMIT = 4)를 돌려준다
    expect(contextSrc).toMatch(
      /import\s*\{[^}]*\bvisibleRows\b[^}]*\}\s*from\s*'\.\/recordingListModel'/,
    );
    expect(contextCode).toContain('recent: () => visibleRows(listStopped(rt.fs))');
    expect(LIST_LIMIT).toBe(4);
    expect(visibleRows([1, 2, 3, 4, 5])).toEqual([1, 2, 3, 4]);
  });

  it('RecordingHero·RecordingListRow·RecordingEmpty는 recordingTokens·recordingListModel·CourseTile을 쓰고 치수·색 리터럴을 직접 쓰지 않는다', () => {
    expect(heroSrc).toMatch(/import\s*\{[^}]*\bCourseTile\b[^}]*\}\s*from\s*'\.\/CourseTile'/);
    expect(heroSrc).toMatch(/import\s*\{[^}]*\boverviewBars\b[^}]*\}\s*from\s*'\.\/levelSeries'/);
    expect(heroSrc).toMatch(
      /import\s*\{[^}]*\bheroSubOf\b[^}]*\blistRowOf\b[^}]*\}\s*from\s*'\.\/recordingListModel'/,
    );
    expect(heroSrc).toMatch(/import\s*\{[^}]*\bHERO\b[^}]*\}\s*from\s*'\.\/recordingTokens'/);

    expect(rowSrc).toMatch(/import\s*\{[^}]*\bCourseTile\b[^}]*\}\s*from\s*'\.\/CourseTile'/);
    expect(rowSrc).toMatch(
      /import\s*\{[^}]*\blistRowOf\b[^}]*\}\s*from\s*'\.\/recordingListModel'/,
    );
    expect(rowSrc).toMatch(/import\s*\{[^}]*\bROW\b[^}]*\}\s*from\s*'\.\/recordingTokens'/);

    expect(emptySrc).toMatch(/import\s*\{[^}]*\bCourseTile\b[^}]*\}\s*from\s*'\.\/CourseTile'/);
    expect(emptySrc).toMatch(/import\s*\{[^}]*\bEMPTY\b[^}]*\}\s*from\s*'\.\/recordingTokens'/);
    expect(emptySrc).toMatch(
      /import\s*\{[^}]*\buseCourseChoices\b[^}]*\}\s*from\s*'\.\/useCourseChoices'/,
    );

    const idleBodies = `${heroFnCode}\n${rowFnCode}\n${emptyCode}`;
    for (const n of [
      '14',
      '12',
      '4',
      '28',
      '18',
      '20',
      '40',
      '19',
      '25',
      '15',
      '34',
      '10',
      '2.4',
      '0.6',
      '5',
      '17',
      '22',
      '36',
      '6',
      '120',
      '68',
      '999',
      '32',
      '16',
      '23',
      '21',
      '26',
    ]) {
      expect(idleBodies).not.toMatch(new RegExp(`(?<![.\\w])${n}(?![.\\w])`));
    }

    for (const color of [
      '#141417',
      '#1C1C1E',
      '#FFFFFF',
      '#CACAD1',
      '#A2A2AA',
      '#5EDDB2',
      '#FF8A80',
      'rgba(255,255,255,0.42)',
      'rgba(255,255,255,0.14)',
      'rgba(255,255,255,0.09)',
      'rgba(255,255,255,0.1)',
    ]) {
      expect(heroCode).not.toContain(color);
      expect(rowCode).not.toContain(color);
      expect(emptyCode).not.toContain(color);
    }

    for (const ref of [
      'HERO.marginTop',
      'HERO.marginX',
      'HERO.marginBottom',
      'HERO.radius',
      'HERO.ink[scheme]',
      'HERO.pad.y',
      'HERO.pad.x',
      'HERO.tile',
      'HERO.gap',
      'HERO.title.size',
      'HERO.title.leading',
      'HERO.title.weight',
      'HERO.title.color',
      'HERO.sub.size',
      'HERO.sub.leading',
      'HERO.sub.color',
      'HERO.sub.marginTop',
      'HERO.chev.size',
      'HERO.chev.color',
      'HERO.wave.h',
      'HERO.wave.top',
      'HERO.wave.step',
      'HERO.wave.bar',
      'HERO.wave.fill',
      'HERO.wave.marginTop',
      'HERO.wave.pin',
      'HERO.wave.pinLineOpacity',
      'HERO.status.marginTop',
      'HERO.status.size',
      'HERO.status.leading',
      'HERO.status.weight',
      'HERO.status.color',
      'HERO.status.errColor',
      'HERO.status.barH',
      'HERO.status.barBg',
      'HERO.status.barFill',
      'HERO.status.gap',
    ]) {
      expect(heroCode).toContain(ref);
    }

    for (const ref of [
      'ROW.padY',
      'ROW.padX',
      'ROW.gap',
      'ROW.tile',
      'ROW.title.size',
      'ROW.title.leading',
      'ROW.title.weight',
      'ROW.sub.size',
      'ROW.sub.leading',
      'ROW.sub.marginTop',
      'ROW.sub.colorToken',
      'ROW.status.marginTop',
      'ROW.status.size',
      'ROW.status.leading',
      'ROW.status.gap',
      'ROW.status.progressToken',
      'ROW.status.doneToken',
      'ROW.status.doneWeight',
      'ROW.status.errorToken',
      'ROW.status.errorWeight',
      'ROW.bar.h',
      'ROW.bar.maxW',
      'ROW.bar.radius',
      'ROW.bar.marginLeft',
      'ROW.retry.h',
      'ROW.retry.padX',
      'ROW.retry.size',
      'ROW.retry.weight',
      'ROW.retry.marginTop',
      'ROW.retry.hit',
      'ROW.retry.bgToken',
      'ROW.chev.size',
      'ROW.chev.colorToken',
      'ROW.sepLeft',
      'RADIUS.capsule',
    ]) {
      expect(rowCode).toContain(ref);
    }

    for (const ref of [
      'EMPTY.padX',
      'EMPTY.title.size',
      'EMPTY.title.leading',
      'EMPTY.title.weight',
      'EMPTY.lead.size',
      'EMPTY.lead.leading',
      'EMPTY.lead.marginTop',
      'EMPTY.lead.colorToken',
      'EMPTY.listTop',
      'EMPTY.listGap',
      'EMPTY.itemGap',
      'EMPTY.box.size',
      'EMPTY.box.radius',
      'EMPTY.box.icon',
      'EMPTY.box.iconColor',
      'EMPTY.box.ink[scheme]',
      'EMPTY.itemTitle.size',
      'EMPTY.itemTitle.leading',
      'EMPTY.itemTitle.weight',
      'EMPTY.itemSub.size',
      'EMPTY.itemSub.leading',
      'EMPTY.itemSub.marginTop',
      'EMPTY.itemSub.colorToken',
      'EMPTY.mine.marginTop',
      'EMPTY.mine.text.size',
      'EMPTY.mine.text.leading',
      'EMPTY.mine.cols',
      'EMPTY.mine.gap',
      'EMPTY.mine.rowTop',
      'EMPTY.mine.tile',
      'EMPTY.mine.labelSize',
      'EMPTY.mine.labelLeading',
      'EMPTY.mine.labelGap',
    ]) {
      expect(emptyCode).toContain(ref);
    }
  });

  it('검은 카드·흰 줄·다시 올리기·빈 화면의 이동 경로·파형·문구·옛 기록 방어 규칙을 지킨다', () => {
    // 검은 카드: onStage 과목 칸, overviewBars, levels null 생략, /record-done 이동, 카드 안 흰 글 다시 올리기
    expect(heroCode).toContain('<CourseTile course={item.course} size={HERO.tile} onStage />');
    expect(heroCode).toContain(
      'Math.floor((waveWidth + HERO.wave.step - HERO.wave.bar) / HERO.wave.step)',
    );
    expect(heroCode).toContain('overviewBars(manifest.levels, barCount)');
    expect(heroCode).toContain('if (!bars || bars.length === 0) return null;');
    expect(heroCode).toContain(
      "router.push({ pathname: '/record-done', params: { id: manifest.id } })",
    );
    expect(heroCode).toContain('const HERO_STATUS_ICON = 15;');
    expect(heroCode).toContain('const HERO_CHECK_STROKE = 2.6;');
    expect(heroCode).toContain('backgroundColor: STAGE.chips.bg');
    expect(heroCode).toContain('color: HERO.title.color');
    expect(heroCode).toContain('STAGE.shadow.darkBorder.width');
    expect(heroCode).toContain('STAGE.shadow.darkBorder.color');
    expect(heroCode).toContain("'다시 올리기'");

    // 흰 줄: 밝은 바탕 과목 칸, 1px 구분선, 누르면 fill 바탕, /record-done 이동, 다시 올리기
    expect(rowCode).toContain('<CourseTile course={item.course} size={ROW.tile} />');
    expect(rowCode).not.toContain('onStage');
    expect(rowCode).toContain('const ROW_TILE_TOP = 1;');
    expect(rowCode).toContain('const ROW_SEP_HEIGHT = 1;');
    expect(rowCode).toContain('const ROW_STATUS_ICON = 16;');
    expect(rowCode).toContain("backgroundColor: pressed ? colors.fill : 'transparent'");
    expect(rowCode).toContain('marginLeft: ROW.sepLeft');
    expect(rowCode).toContain('backgroundColor: colors.sep');
    expect(rowCode).toContain(
      "router.push({ pathname: '/record-done', params: { id: manifest.id } })",
    );
    expect(rowCode).toContain("'다시 올리기'");

    // 빈 화면: 필수 문구·아이콘 셋·과목 목록 없을 때 통째 숨김
    for (const copy of [
      '첫 수업을 녹음해 보세요',
      '수업이 끝나면 이렇게 정리해 드려요.',
      '요약',
      '수업 내용을 몇 줄로',
      '확인할 일정',
      '수업에서 말로 나온 과제·시험 날짜',
      '중요 표시한 지점',
      '녹음 중에 누른 자리를 먼저 정리',
      '과목마다 모양이 달라서 목록에서 바로 찾아요.',
    ]) {
      expect(emptyCode).toContain(copy);
    }
    expect(emptyCode).toContain("icon: 'sparkles'");
    expect(emptyCode).toContain("icon: 'calendar'");
    expect(emptyCode).toContain("icon: 'flag'");
    expect(emptyCode).toContain('strokeWidth={TILE_STROKE}');
    expect(emptyCode).toContain('loaded && !failed ? courses.slice(0, EMPTY.mine.cols) : []');
    expect(emptyCode).toContain('shownCourses.length > 0');

    // 옛 기록(course·levels 없음) 방어: 던지지 않고 과목 없음/서버 과목 이름 + 파형 자리 없음(null)
    const legacy: Manifest = {
      v: 1,
      id: 'legacy-idle-1',
      started_at: new Date(2026, 11, 7, 10, 44).toISOString(),
      settings: REC_SETTINGS,
      takes: [{ file: 'ExpoAudio/a.aac', offset_ms: 0, duration_ms: 45 * 60_000 }],
      marks: [],
      events: [],
      status: 'stopped',
      health_at: new Date(2026, 11, 7, 11, 29).toISOString(),
      consent: null,
    };
    const noneItem = listRowOf(legacy, null);
    expect(noneItem.course).toBeNull();
    expect(noneItem.title).toBe('과목 없음 · 12/7 (월)');
    expect(heroSubOf(noneItem)).toBe('10:44 · 45분');
    expect(overviewBars(legacy.levels, 60)).toBeNull();

    const serverNamed = listRowOf(legacy, {
      id: 'legacy-idle-1',
      courseName: '회로이론',
      startedAt: legacy.started_at,
      endedAt: legacy.health_at,
      status: 'ready',
      progress: 100,
      errorCode: null,
    });
    expect(serverNamed.course).toBe('회로이론');
    expect(serverNamed.title).toBe('회로이론 · 12/7 (월)');
  });

  it('확정 시안 B+ 대기 화면 값 표(HERO·ROW·EMPTY·과목 칸)가 화면 코드의 상수와 같다', () => {
    expect(TILE_SIZES.hero).toBe(40);
    expect(TILE_SIZES.row).toBe(36);
    expect(TILE_STROKE).toBe(2);
    expect(HERO).toEqual({
      marginTop: 14,
      marginX: 12,
      marginBottom: 4,
      radius: 28,
      ink: { light: '#141417', dark: '#1C1C1E' },
      pad: { y: 18, x: 20 },
      tile: 40,
      gap: 12,
      title: { size: 19, leading: 25, weight: '700', color: '#FFFFFF' },
      sub: { size: 15, leading: 20, color: '#CACAD1', marginTop: 1 },
      chev: { size: 18, color: '#A2A2AA' },
      wave: {
        h: 34,
        top: 10,
        step: 4,
        bar: 2.4,
        fill: 'rgba(255,255,255,0.42)',
        marginTop: 14,
        pin: '#FF8A80',
        pinLineOpacity: 0.6,
      },
      status: {
        marginTop: 12,
        size: 14,
        leading: 19,
        weight: '600',
        color: '#5EDDB2',
        errColor: '#FF8A80',
        barH: 5,
        barBg: 'rgba(255,255,255,0.14)',
        barFill: '#5EDDB2',
        gap: 10,
      },
    });

    expect(ROW).toEqual({
      padY: 14,
      padX: 20,
      gap: 12,
      tile: 36,
      title: { size: 17, leading: 22, weight: '600' },
      sub: { size: 15, leading: 20, marginTop: 2, colorToken: 'fg2' },
      status: {
        marginTop: 6,
        size: 14,
        leading: 19,
        gap: 6,
        progressToken: 'fg2',
        doneToken: 'accentText',
        doneWeight: '600',
        errorToken: 'destructive',
        errorWeight: '600',
      },
      bar: { h: 4, maxW: 120, radius: 2, marginLeft: 4 },
      retry: {
        h: 36,
        padX: 14,
        size: 15,
        weight: '600',
        marginTop: 10,
        hit: 4,
        bgToken: 'fill',
      },
      chev: { size: 18, colorToken: 'fg3' },
      sepLeft: 68,
      listTop: 6,
    });

    expect(EMPTY).toEqual({
      padX: 28,
      title: { size: 25, leading: 32, weight: '700' },
      lead: { size: 16, leading: 23, marginTop: 6, colorToken: 'fg2' },
      listTop: 22,
      listGap: 16,
      itemGap: 14,
      box: {
        size: 40,
        radius: 12,
        icon: 20,
        iconColor: '#FF8A80',
        ink: { light: '#141417', dark: '#1C1C1E' },
      },
      itemTitle: { size: 17, leading: 22, weight: '600' },
      itemSub: { size: 15, leading: 21, marginTop: 1, colorToken: 'fg2' },
      mine: {
        marginTop: 26,
        text: { size: 15, leading: 21 },
        cols: 5,
        gap: 4,
        rowTop: 10,
        tile: 36,
        labelSize: 14,
        labelLeading: 18,
        labelGap: 6,
      },
    });
  });
});

describe('RecordDoneScreen·SavedCard 수업 끝난 뒤 화면 소스 읽기 규약(D-563 확정 시안 B+)', () => {
  const doneSrc = read('./RecordDoneScreen.tsx');
  const doneCode = stripComments(doneSrc);
  const savedSrc = read('./SavedCard.tsx');
  const savedCode = stripComments(savedSrc);
  const tileSrc = read('./CourseTile.tsx');
  const tileCode = stripComments(tileSrc);

  const savedFnCode = savedCode.slice(savedCode.indexOf('export function SavedCard('));
  const pillCode = doneCode.slice(
    doneCode.indexOf('const pill ='),
    doneCode.indexOf('const block ='),
  );
  const heroAndCourseCode = doneCode.slice(
    doneCode.indexOf('onLayout={(e) => setHeroEnd'),
    doneCode.indexOf('{ready && lecture.failed ?'),
  );

  it('RecordDoneScreen과 SavedCard는 SavedCard·CourseTile·recordingTokens·recordingListModel·overviewBars를 조립한다', () => {
    expect(doneSrc).toMatch(/import\s*\{[^}]*\bSavedCard\b[^}]*\}\s*from\s*'\.\/SavedCard'/);
    expect(doneSrc).toMatch(/import\s*\{[^}]*\bCourseTile\b[^}]*\}\s*from\s*'\.\/CourseTile'/);
    expect(doneSrc).toMatch(
      /import\s*\{[^}]*\bPILL\b[^}]*\bSAVED\b[^}]*\}\s*from\s*'\.\/recordingTokens'/,
    );
    expect(doneSrc).toMatch(
      /import\s*\{[^}]*\bsavedCardOf\b[^}]*\}\s*from\s*'\.\/recordingListModel'/,
    );

    expect(savedSrc).toMatch(/import\s*\{[^}]*\bCourseTile\b[^}]*\}\s*from\s*'\.\/CourseTile'/);
    expect(savedSrc).toMatch(/import\s*\{[^}]*\boverviewBars\b[^}]*\}\s*from\s*'\.\/levelSeries'/);
    expect(savedSrc).toMatch(
      /import\s*\{[^}]*\bsavedCardOf\b[^}]*\}\s*from\s*'\.\/recordingListModel'/,
    );
    expect(savedSrc).toMatch(
      /import\s*\{[^}]*\bSAVED\b[^}]*\bSTAGE\b[^}]*\}\s*from\s*'\.\/recordingTokens'/,
    );
    expect(savedSrc).toMatch(
      /import\s*\{[^}]*\bsplitStatusPercent\b[^}]*\}\s*from\s*'\.\/recordDoneView'/,
    );

    expect(doneCode).toContain('<SavedCard manifest={m} row={row} progress={prog} />');
    expect(doneCode).toContain('<CourseTile course={courseName} size={PILL.tile} inverted={on} />');
    expect(savedCode).toContain('<CourseTile course={card.course} size={SAVED.tile} onStage />');
  });

  it('SavedCard와 RecordDoneScreen 머리·과목 캡슐에 치수·색 숫자 리터럴을 직접 쓰지 않고 SAVED·PILL 토큰을 참조한다', () => {
    const checked = `${savedFnCode}\n${pillCode}\n${heroAndCourseCode}`;

    for (const n of [
      '18',
      '28',
      '20',
      '40',
      '17',
      '22',
      '14',
      '48',
      '56',
      '10',
      '4',
      '2.4',
      '12',
      '15',
      '6',
      '3',
      '44',
      '7',
      '16',
      '8',
      '30',
      '999',
    ]) {
      expect(checked).not.toMatch(new RegExp(`(?<![.\\w])${n}(?![.\\w])`));
    }

    for (const color of [
      '#141417',
      '#1C1C1E',
      '#FFFFFF',
      '#CACAD1',
      '#5EDDB2',
      '#FF8A80',
      'rgba(255,255,255,0.45)',
      'rgba(255,255,255,0.16)',
      'rgba(255,255,255,0.09)',
    ]) {
      expect(savedCode).not.toContain(color);
      expect(doneCode).not.toContain(color);
    }

    for (const ref of [
      'SAVED.marginTop',
      'SAVED.radius',
      'STAGE.ink[scheme]',
      'SAVED.pad.y',
      'SAVED.pad.x',
      'STAGE.shadow.light.color',
      'STAGE.shadow.light.offsetY',
      'STAGE.shadow.light.radius',
      'STAGE.shadow.light.opacity',
      'STAGE.shadow.darkBorder.width',
      'STAGE.shadow.darkBorder.color',
      'SAVED.tile',
      'SAVED.name.size',
      'SAVED.name.leading',
      'SAVED.name.weight',
      'SAVED.name.color',
      'SAVED.time.size',
      'SAVED.time.leading',
      'SAVED.time.color',
      'SAVED.big.size',
      'SAVED.big.leading',
      'SAVED.big.weight',
      'SAVED.big.marginTop',
      'SAVED.wave.h',
      'SAVED.wave.top',
      'SAVED.wave.step',
      'SAVED.wave.bar',
      'SAVED.wave.fill',
      'SAVED.wave.marginTop',
      'SAVED.up.marginTop',
      'SAVED.up.size',
      'SAVED.up.leading',
      'SAVED.up.color',
      'SAVED.up.gap',
      'SAVED.up.barH',
      'SAVED.up.barRadius',
      'SAVED.up.barBg',
      'SAVED.up.barFill',
      'HERO.wave.pin',
      'HERO.status.errColor',
    ]) {
      expect(savedCode).toContain(ref);
    }

    for (const ref of [
      'PILL.h',
      'PILL.padL',
      'PILL.padR',
      'PILL.gap',
      'PILL.tile',
      'PILL.size',
      'PILL.weight',
      'PILL.selectedBg',
      'PILL.selectedFg',
      'RADIUS.capsule',
    ]) {
      expect(doneCode).toContain(ref);
    }
  });

  it('필수 문구·과목 캡슐 반전·QA 장면 연결·기존 동작 보존과 옛 기록 방어 규칙을 지킨다', () => {
    // 필수 문구
    for (const copy of [
      '녹음을 저장했어요',
      '수업 정리',
      '고르면 그 과목 일정과 함께 정리해요',
      '정리가 끝나면 대화방에서 알려 드릴게요',
      '어느 수업이었어요?',
      '과목 없음',
    ]) {
      expect(doneCode).toContain(copy);
    }
    expect(doneCode).toContain('조각 ${prog.sent}/${prog.total} 올림');

    // 과목 캡슐: 초록 선택(colors.accent) 제거, fg 바탕·bg 글, CourseTile inverted 지원
    expect(pillCode).not.toContain('colors.accent');
    expect(pillCode).toContain('colors[PILL.selectedBg]');
    expect(pillCode).toContain('colors[PILL.selectedFg]');
    expect(tileCode).toContain('inverted = false');
    expect(tileCode).toContain("const bg = inverted ? 'transparent' : spec.bg;");
    expect(tileCode).toContain('const fg = inverted ? colors.bg : spec.fg;');

    // QA 장면 연결(일반 번들에 qaBpScene을 끌어오지 않고 정적 분기 유지)
    expect(doneSrc).not.toContain("from './qaBpScene'");
    expect(doneCode).toContain("if (process.env.EXPO_PUBLIC_QA !== '1') return null;");
    expect(doneCode).toContain(`'bp-done': '${BP_DONE_ID}'`);
    expect(doneCode).toContain(`'bp-done-nocourse': '${BP_DONE_ID}'`);

    // 기존 동작(정리 구역·일정 카드·다시 올리기·닫기·과목 선택·위 유리 띠) 보존
    expect(doneCode).toContain('<LectureItemCard');
    expect(doneCode).toContain('<GlassButton label="닫기" onPress={close}>');
    expect(doneCode).toContain('<GlassChip');
    expect(doneCode).toContain('<StatusChip');
    expect(doneCode).toContain('rec.setCourse(id, c)');
    expect(doneCode).toContain('rec.setCourse(id, null)');
    expect(doneCode).toContain('rec.retryUpload(id!, row).then(refresh)');

    // 파형: levels가 없으면 null 반환(옛 기록 방어)
    expect(savedCode).toContain('overviewBars(manifest.levels, barCount)');
    expect(savedCode).toContain('if (!bars || bars.length === 0) return null;');
    expect(savedCode).toContain('tabular');

    // 옛 기록(course·levels 없음) 방어: upload.course → 서버 행 이름 → 과목 없음, 파형 없음
    const legacyNoCourse: Manifest = {
      v: 1,
      id: 'legacy-done-1',
      started_at: new Date(2026, 11, 7, 13, 2).toISOString(),
      settings: REC_SETTINGS,
      takes: [{ file: 'ExpoAudio/a.aac', offset_ms: 0, duration_ms: 45 * 60_000 + 12_000 }],
      marks: [],
      events: [],
      status: 'stopped',
      health_at: new Date(2026, 11, 7, 13, 47, 12).toISOString(),
      consent: null,
    };
    const noneCard = savedCardOf(legacyNoCourse, null, null);
    expect(noneCard.course).toBeNull();
    expect(noneCard.courseLabel).toBe('과목 없음');
    expect(noneCard.big).toBe('45:12');
    expect(noneCard.status.label).toBe('올리는 중');
    expect(overviewBars(legacyNoCourse.levels, 60)).toBeNull();

    const serverNamed = savedCardOf(legacyNoCourse, {
      id: 'legacy-done-1',
      courseName: '회로이론',
      startedAt: legacyNoCourse.started_at,
      endedAt: legacyNoCourse.health_at,
      status: 'ready',
      progress: 100,
      errorCode: null,
    });
    expect(serverNamed.course).toBe('회로이론');
    expect(serverNamed.courseLabel).toBe('회로이론');
    expect(serverNamed.status).toMatchObject({ kind: 'done', label: '정리 끝' });
  });

  it('확정 시안 B+ 끝난 뒤 값 표(큰 제목·SAVED·PILL·설명)가 화면 코드의 상수와 같다', () => {
    expect(TYPE_SCALE.title1.size).toBe(27);
    expect(Math.round(TYPE_SCALE.title1.size * TYPE_SCALE.title1.leading)).toBe(34);
    expect(TYPE_SCALE.title1.weight).toBe('700');
    expect(TYPE_SCALE.meta.size).toBe(15);
    expect(Math.round(TYPE_SCALE.meta.size * TYPE_SCALE.meta.leading)).toBe(20);
    expect(STAGE.ink).toEqual({ light: '#141417', dark: '#1C1C1E' });
    expect(STAGE.shadow.darkBorder).toEqual({ width: 1, color: 'rgba(255,255,255,0.09)' });
    expect(TILE_SIZES.hero).toBe(40);
    expect(TILE_SIZES.chip).toBe(30);
    expect(RADIUS.capsule).toBe(999);

    expect(SAVED).toEqual({
      marginTop: 18,
      radius: 28,
      pad: { y: 18, x: 20 },
      tile: 40,
      name: { size: 17, leading: 22, weight: '700', color: '#FFFFFF' },
      time: { size: 14, leading: 20, color: '#CACAD1' },
      big: { size: 48, leading: 56, weight: '200', marginTop: 2 },
      wave: {
        h: 40,
        top: 10,
        step: 4,
        bar: 2.4,
        fill: 'rgba(255,255,255,0.45)',
        marginTop: 10,
      },
      up: {
        marginTop: 12,
        size: 15,
        leading: 20,
        color: '#CACAD1',
        gap: 10,
        barH: 6,
        barRadius: 3,
        barBg: 'rgba(255,255,255,0.16)',
        barFill: '#5EDDB2',
      },
    });

    expect(PILL).toEqual({
      h: 44,
      padL: 7,
      padR: 16,
      gap: 8,
      tile: 30,
      size: 16,
      weight: '600',
      selectedBg: 'fg',
      selectedFg: 'bg',
    });
  });
});

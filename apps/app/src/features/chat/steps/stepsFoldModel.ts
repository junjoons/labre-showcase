// D-546 '라브레가 한 일' 접힘 줄의 그림 종류 표(순수, 화면 없음). 줄·머리 줄 값(stepsModel)에서
// 아이콘 종류·색 토큰 이름·오른쪽 열 종류를 정한다. 숫자·색 값은 stepTokens가 단일 출처고, 여기는 이름만 쓴다.
import type { StepLine, StepsView } from './stepsModel';
import type { StepLineLook } from './stepTokens';

/** stepTokens의 STEP_COLORS 안 색 이름. */
export type StepColorName = 'fg' | 'fg2' | 'fg3' | 'dsFg' | 'chgFg' | 'chkFg' | 'accentText';

/** 머리 글을 다시 그리는 간격(기존 TaskCard의 TICK_MS와 같다): 1초 단위로 흔들지 않는다. */
export const STEPS_TICK_MS = 5_000;

export interface StepLineLookValue {
  /** spinner = 도는 고리, glyph = 줄의 아이콘 이름 그대로. */
  icon: 'spinner' | 'glyph';
  /** StepLine 부품이 색을 읽는 모양(stepLineColors). */
  look: StepLineLook;
  iconColor: StepColorName;
  labelColor: StepColorName;
  subColor: StepColorName;
  /** 이름표만 600(실행 중인 줄). */
  bold: boolean;
  right: 'none' | 'text' | 'tag';
}

const rightKind = (line: StepLine): StepLineLookValue['right'] =>
  line.tag ? 'tag' : line.right ? 'text' : 'none';

type Base = Omit<StepLineLookValue, 'right'>;

/** 시안 표: run·ok(도구)·ok(상태 줄)·fail·pending·wait·hold. */
export function stepLineLook(line: StepLine): StepLineLookValue {
  const right = rightKind(line);
  const base = ((): Base => {
    switch (line.state) {
      case 'run':
        return {
          icon: 'spinner',
          look: 'tool',
          iconColor: 'accentText',
          labelColor: 'fg',
          subColor: 'fg2',
          bold: true,
        };
      case 'ok':
        return line.rowKind === 'tool'
          ? {
              icon: 'glyph',
              look: 'tool',
              iconColor: 'fg2',
              labelColor: 'fg',
              subColor: 'fg2',
              bold: false,
            }
          : {
              icon: 'glyph',
              look: 'state',
              iconColor: 'fg3',
              labelColor: 'fg2',
              subColor: 'fg3',
              bold: false,
            };
      case 'fail':
        return {
          icon: 'glyph',
          look: 'fail',
          iconColor: 'dsFg',
          labelColor: 'fg',
          subColor: 'fg2',
          bold: false,
        };
      case 'pending':
        return {
          icon: 'glyph',
          look: 'dim',
          iconColor: 'fg3',
          labelColor: 'fg3',
          subColor: 'fg3',
          bold: false,
        };
      case 'wait':
        return {
          icon: 'glyph',
          look: 'state',
          iconColor: 'fg3',
          labelColor: 'fg2',
          subColor: 'fg3',
          bold: false,
        };
      case 'hold': {
        const approval = line.icon === 'shield';
        return {
          icon: 'glyph',
          look: approval ? 'approval' : 'blocked',
          iconColor: approval ? 'chkFg' : 'chgFg',
          labelColor: 'fg',
          subColor: 'fg2',
          bold: false,
        };
      }
    }
  })();
  return { ...base, right };
}

export interface StepHeadLookValue {
  /** StepsHead 부품의 iconKind. */
  iconKind: 'running' | 'waiting' | 'blocked' | 'approval' | 'done' | 'stopped';
  icon: 'spinner' | 'circle-pause' | 'circle-check';
  color: StepColorName;
}

/** 머리 아이콘 종류와 색: 진행·기다림 = 고리, 막힘 = circle-pause(승인 대기 chkFg·그 밖 chgFg), 끝남 = circle-check, 멈춤 = circle-pause fg3. */
export function stepHeadLook(view: StepsView): StepHeadLookValue {
  switch (view.status) {
    case 'running':
      return { iconKind: 'running', icon: 'spinner', color: 'accentText' };
    case 'waiting':
      return { iconKind: 'waiting', icon: 'spinner', color: 'accentText' };
    case 'blocked':
      return view.tone === 'chk'
        ? { iconKind: 'approval', icon: 'circle-pause', color: 'chkFg' }
        : { iconKind: 'blocked', icon: 'circle-pause', color: 'chgFg' };
    case 'done':
      return { iconKind: 'done', icon: 'circle-check', color: 'accentText' };
    case 'stopped':
      return { iconKind: 'stopped', icon: 'circle-pause', color: 'fg3' };
  }
}

/** 머리 글에 시간이 드는 상태(진행·기다림)만 시계를 돌린다. */
export const stepsTicking = (view: StepsView): boolean =>
  view.status === 'running' || view.status === 'waiting';

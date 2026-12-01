import { LABRE_DARK, LABRE_LIGHT, type LabreTheme } from '../../../../packages/shared/src/tokens';

// packages/shared는 그대로 두고 앱에서만 v3 색(docs/design/liquid-glass-1109/DESIGN.md colors)으로 덮어쓴다(D-32 선례, D-88).
// urgent: D-0·D-1 채움 칩 색. glassSolid: 유리 대체(투명도 줄이기·API 없음)용 불투명 면.
// destructiveFill: 위험 버튼 채움(흰 글자, D-258). 새 색이 아니라 이미 있던 빨강(밝게 #C4161C, 어둡게 shared의 #D70015)이다.
export type AppTheme = LabreTheme & {
  readonly urgent: string;
  readonly glassSolid: string;
  readonly destructiveFill: string;
};

export const APP_LIGHT: AppTheme = {
  ...LABRE_LIGHT,
  grouped: '#F4F4F7',
  fg: '#111114',
  fg2: '#4E4E55',
  fg3: '#67676E',
  accentSoft: '#E4F3EC',
  bubbleIn: '#F1F1F4',
  ddFg: '#B0300C',
  chkFg: '#7E5300',
  chkBg: '#FFF1CF',
  destructive: '#C4161C',
  urgent: '#B0300C',
  glassSolid: '#EEEEF2',
  destructiveFill: '#C4161C',
};

export const APP_DARK: AppTheme = {
  ...LABRE_DARK,
  fg: '#F5F5F7',
  fg2: '#CACAD1',
  fg3: '#A2A2AA',
  accentFg: '#00160E',
  bubbleIn: '#232327',
  ddFg: '#FF8A6E',
  urgent: '#FF8A6E',
  glassSolid: '#2A2A2E',
  destructiveFill: LABRE_LIGHT.destructive,
};

export const APP_COLORS: { light: AppTheme; dark: AppTheme } = {
  light: APP_LIGHT,
  dark: APP_DARK,
};

// 손쉬운 사용 '명암 높이기' 한 벌: 보조 글자 한 단계 진하게, 구분선·유리 테두리 진하게.
export const APP_COLORS_HC: { light: AppTheme; dark: AppTheme } = {
  light: {
    ...APP_LIGHT,
    fg2: '#3A3A41',
    fg3: '#4E4E55',
    sep: 'rgba(60,60,67,0.42)',
    glassBorder: 'rgba(0,0,0,0.36)',
  },
  dark: {
    ...APP_DARK,
    fg2: '#E2E2E8',
    fg3: '#CACAD1',
    sep: 'rgba(160,160,166,0.7)',
    glassBorder: 'rgba(255,255,255,0.42)',
  },
};

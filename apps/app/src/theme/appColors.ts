import { LABRE_COLORS, LABRE_DARK, type LabreTheme } from '../../../../packages/shared/src/tokens';

// packages/shared는 그대로 두고 앱에서만 다크 글자 색을 덮어쓴다(D-32 실기기 피드백).
// 다크 배경(#000, surface #1C1C1E, surface2 #2C2C2E) 위 대비: fg 7:1 이상, fg2·fg3 4.5:1 이상.
export const APP_DARK: LabreTheme = {
  ...LABRE_DARK,
  fg: '#FCFCFE',
  fg2: '#C7C7CF',
  fg3: '#A0A0A8',
};

export const APP_COLORS: { light: LabreTheme; dark: LabreTheme } = {
  light: LABRE_COLORS.light,
  dark: APP_DARK,
};

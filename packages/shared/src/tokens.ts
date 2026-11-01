// 디자인 토큰 (SCREENS §4). 플랫폼 의존 없이 RN과 웹이 함께 쓴다.

export const LABRE_LIGHT = {
  bg: '#FFFFFF',
  grouped: '#F2F2F7',
  surface: '#FFFFFF',
  surface2: '#F4F4F7',
  fill: 'rgba(118,118,128,0.12)',
  fg: '#0B0B0F',
  fg2: '#5F5F66',
  fg3: '#8A8A8E',
  sep: 'rgba(60,60,67,0.16)',
  accent: '#0F7B5F',
  accentFg: '#FFFFFF',
  accentSoft: '#E3F3EC',
  accentText: '#0B6A51',
  bubbleIn: '#EEEEF1',
  bubbleOut: '#0F7B5F',
  bubbleOutFg: '#FFFFFF',
  ddFg: '#B93A0B',
  ddBg: '#FFEDE4',
  chgFg: '#6236C7',
  chgBg: '#F2EDFF',
  chkFg: '#835400',
  chkBg: '#FFF3D1',
  recFg: '#C0261C',
  recBg: '#FDECEA',
  glass: 'rgba(255,255,255,0.78)',
  glassBorder: 'rgba(0,0,0,0.08)',
  homeInd: '#000000',
  statusFg: '#000000',
  destructive: '#D70015',
  destructiveSoft: 'rgba(215,0,21,0.07)',
  scrim: 'rgba(0,0,0,0.32)',
  scrimDetail: 'rgba(0,0,0,0.38)',
  dynamicIsland: '#000000',
  splitThumb: '#FFFFFF',
  alert: '#007AFF',
} as const;

export const LABRE_DARK = {
  bg: '#000000',
  grouped: '#000000',
  surface: '#1C1C1E',
  surface2: '#2C2C2E',
  fill: 'rgba(118,118,128,0.24)',
  fg: '#F5F5F7',
  fg2: '#A1A1A8',
  fg3: '#6E6E73',
  sep: 'rgba(84,84,88,0.6)',
  accent: '#3CCB9C',
  accentFg: '#04150F',
  accentSoft: 'rgba(60,203,156,0.16)',
  accentText: '#5EDDB2',
  bubbleIn: '#26262A',
  bubbleOut: '#17795D',
  bubbleOutFg: '#FFFFFF',
  ddFg: '#FF9B73',
  ddBg: 'rgba(255,110,60,0.18)',
  chgFg: '#BCA6FF',
  chgBg: 'rgba(150,115,255,0.2)',
  chkFg: '#F2C14E',
  chkBg: 'rgba(242,193,78,0.16)',
  recFg: '#FF8A80',
  recBg: 'rgba(255,69,58,0.2)',
  glass: 'rgba(44,44,46,0.72)',
  glassBorder: 'rgba(255,255,255,0.1)',
  homeInd: '#FFFFFF',
  statusFg: '#FFFFFF',
  destructive: '#FF6961',
  destructiveSoft: 'rgba(255,105,97,0.16)',
  scrim: 'rgba(0,0,0,0.32)',
  scrimDetail: 'rgba(0,0,0,0.38)',
  dynamicIsland: '#000000',
  splitThumb: '#5A5A5F',
  alert: '#0A84FF',
} as const;

export type LabreColorToken = keyof typeof LABRE_LIGHT;
export type LabreTheme = { readonly [K in LabreColorToken]: string };

export const LABRE_COLORS = { light: LABRE_LIGHT, dark: LABRE_DARK } as const;

export const LABRE_FONT_FAMILY = {
  ios: "-apple-system, BlinkMacSystemFont, 'Pretendard Variable', 'Apple SD Gothic Neo', system-ui, sans-serif",
  android:
    "'Pretendard Variable', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', system-ui, sans-serif",
} as const;

export const LABRE_TYPE = {
  letterSpacingBase: -0.01,
  letterSpacingTitle: -0.03,
  lineHeightBody: 1.4,
  weights: { regular: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800 },
  sizes: {
    h1: 34,
    display: 30,
    title: 28,
    cardTitle: 20,
    button: 17,
    rowTitle: 16,
    body: 15,
    caption: 14,
    label: 13,
    chip: 12,
  },
} as const;

export const LABRE_RADIUS = {
  grabber: 3,
  mark: 4,
  tag: 6,
  input: 8,
  radioCard: 10,
  panel: 14,
  listCard: 18,
  card: 20,
  segment: 22,
  composer: 23,
  button: 25,
  sheet: 36,
  sheetLarge: 38,
  phoneFrame: 55,
} as const;

export const LABRE_SPACING = {
  pageX: 16,
  pageXOnboarding: 24,
  section: 22,
  cardPadY: 14,
  cardPadX: 16,
  rowMinHeight: 52,
  touchMin: 44,
  buttonHeight: 48,
  composerHeight: 46,
  footerBottom: 34,
} as const;

export const LABRE_SHADOW = {
  card: '0 1px 3px rgba(0,0,0,0.06), 0 6px 20px rgba(0,0,0,0.06)',
  cardDark: '0 1px 3px rgba(0,0,0,0.4)',
  sheet: '0 10px 40px rgba(0,0,0,0.25)',
  sheetDark: '0 10px 40px rgba(0,0,0,0.2)',
  settingsSheet: '0 -4px 30px rgba(0,0,0,0.18)',
  switchKnob: '0 3px 8px rgba(0,0,0,0.15), 0 1px 1px rgba(0,0,0,0.16)',
} as const;

export const LABRE_WEB = {
  fontSize: 14,
  panelRadius: 12,
  inputHeight: 40,
  inputRadius: 8,
  actionButtonHeight: 40,
  actionButtonRadius: 10,
  headerMinHeight: 56,
  maxWidth: 1440,
} as const;

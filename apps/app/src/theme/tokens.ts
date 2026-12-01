// 간격·모서리 기준(D-257, 화면 조사 1201 5-1). 색은 appColors, 글자는 textStyle에 있다.
// packages/shared의 LABRE_SPACING·LABRE_RADIUS는 이전 시안 값(입력 8·카드 20 등)이라 잇지 않고 앱 기준을 여기 둔다.
// 이 토큰은 지금 값과 같은 곳에만 쓴다: 값이 다른 곳을 토큰으로 바꾸면 모습이 바뀐다(새 모습은 시안 검수 뒤 다음 카드).

export const SPACE = {
  xs: 4,
  s: 8,
  m: 12,
  l: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  /** 화면 좌우 여백 */
  screenX: 20,
  /** 묶음 사이 */
  groupGap: 24,
} as const;

export const RADIUS = {
  /** 입력칸 */
  input: 12,
  /** 줄 카드·알림 띠 */
  row: 18,
  /** 카드 */
  card: 22,
  /** 목록 묶음 */
  group: 26,
  /** 시트 */
  sheet: 38,
  /** 캡슐(높이 절반으로 깎임) */
  capsule: 999,
} as const;

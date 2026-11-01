// expo-font는 expo의 의존성이라 apps/app package.json에 없다. Metro는 Expo 자동 링크 해석으로
// 찾지만 tsc는 못 찾으므로 쓰는 부분만 선언한다. package.json에 추가되면 이 파일을 지운다.
declare module 'expo-font' {
  export function useFonts(map: Record<string, number>): [boolean, Error | null];
}

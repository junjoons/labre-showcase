import { Redirect } from 'expo-router';

// 옛 URL. 설정 탭 안 하위 화면으로 보낸다.
export default function Screen() {
  return <Redirect href="/settings/routines" withAnchor />;
}

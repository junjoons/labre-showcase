import { Stack } from 'expo-router';

// 직접 /settings/memory 같은 URL로 열어도 뒤로 가기는 설정으로 돌아온다.
export const unstable_settings = { initialRouteName: 'index' };

export default function SettingsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}

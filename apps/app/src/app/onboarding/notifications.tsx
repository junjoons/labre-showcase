import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';
import { Text } from '../../theme';
import { Placeholder, useOnboarding } from '../_layout';

export default function Screen() {
  const { finish } = useOnboarding();
  const router = useRouter();
  return (
    <>
      <Placeholder id="S-04" title="알림 허용·홈 화면 추가" />
      <Pressable
        onPress={() => {
          finish();
          router.replace('/');
        }}
      >
        <Text>완료</Text>
      </Pressable>
    </>
  );
}

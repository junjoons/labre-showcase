import { useRouter } from 'expo-router';
import { Connect } from '../../features/onboarding/Connect';

export default function Screen() {
  const router = useRouter();
  // 제공자 연결은 M2-06. 지금은 값을 받아 바로 다음 단계로 넘어가고 어디에도 남기지 않는다.
  return (
    <Connect
      onSubmit={() => router.push('/onboarding/department')}
      onSkip={() => router.push('/onboarding/department')}
      onBack={() => router.back()}
    />
  );
}

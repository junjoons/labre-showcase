import { useRouter } from 'expo-router';
import { Notify } from '../../features/onboarding/Notify';
import { useOnboarding } from '../../features/onboarding/OnboardingContext';

// S-04 알림 허용. 끝내면 온보딩 완료 상태로 S-05(홈)로 간다.
export default function Screen() {
  const router = useRouter();
  const { finish } = useOnboarding();
  return (
    <Notify
      onBack={() => router.back()}
      onDone={() => {
        finish();
        router.replace('/');
      }}
    />
  );
}

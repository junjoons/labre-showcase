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
        // 스택에 남은 온보딩 화면(시작·학과)을 걷어낸 뒤 홈으로 간다. 안 걷으면 뒤로 밀기가 학과·학년을 다시 꺼낸다(D-266).
        if (router.canDismiss()) router.dismissAll();
        router.replace('/');
      }}
    />
  );
}

import { useRouter } from 'expo-router';
import { deletionNotice } from '../../features/auth/deletionNoticeStore';
import { useOnboarding } from '../../features/onboarding/OnboardingContext';
import { Start } from '../../features/onboarding/Start';

// S-01 온보딩 시작. "시작하기"는 S-02, "이미 쓰고 있어요"는 완료 처리 후 S-05(홈)로 간다.
export default function Screen() {
  const router = useRouter();
  const { finish } = useOnboarding();
  return (
    <Start
      onStart={() => {
        deletionNotice.clear();
        router.push('/onboarding/connect');
      }}
      onSkip={() => {
        deletionNotice.clear();
        finish();
        router.replace('/');
      }}
    />
  );
}

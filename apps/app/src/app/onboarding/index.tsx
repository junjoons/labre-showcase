import { useRouter } from 'expo-router';
import { Start } from '../../features/onboarding/Start';

// S-01 온보딩 시작. "시작하기"는 S-02, "이미 쓰고 있어요"는 S-05(홈)로 간다.
export default function Screen() {
  const router = useRouter();
  return (
    <Start onStart={() => router.push('/onboarding/lms')} onSkip={() => router.replace('/')} />
  );
}

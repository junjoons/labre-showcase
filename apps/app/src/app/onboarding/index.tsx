import { useRouter } from 'expo-router';
import { useData } from '../../data';
import { deletionNotice } from '../../features/auth/deletionNoticeStore';
import { startDemoFlow } from '../../features/onboarding/demo';
import { useOnboarding } from '../../features/onboarding/OnboardingContext';
import { Start } from '../../features/onboarding/Start';

// S-01 온보딩 시작. "시작하기"는 학과·학년, "이미 쓰고 있어요"는 완료 처리 후 S-05(홈)로 간다.
// 체험 모드 입구도 여기 있다(D-250에서 학교 계정 입력 단계를 빼며 옮김).
export default function Screen() {
  const router = useRouter();
  const data = useData();
  const { finish } = useOnboarding();
  return (
    <Start
      onStart={() => {
        deletionNotice.clear();
        router.push('/onboarding/department');
      }}
      onSkip={() => {
        deletionNotice.clear();
        finish();
        router.replace('/');
      }}
      onDemo={async () => {
        const r = await startDemoFlow(true, data);
        if (r === 'started') {
          deletionNotice.clear();
          router.push('/onboarding/department');
        }
        return r === 'started';
      }}
    />
  );
}

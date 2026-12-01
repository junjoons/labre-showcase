import { useRouter } from 'expo-router';
import { useData } from '../../data';
import { Department } from '../../features/onboarding/Department';
import { profileChoice } from '../../features/onboarding/onboardingModel';

// S-03 학과·학년. 고른 값만 내 profiles 행에 남긴다(D-250). 저장이 실패해도 온보딩은 이어 간다(설정 프로필 줄이 비어 보일 뿐).
export default function Screen() {
  const router = useRouter();
  const data = useData();
  return (
    <Department
      onBack={() => router.back()}
      onNext={({ department, gradeIndex }) => {
        const v = profileChoice(department, gradeIndex);
        if (v) void data.saveProfile(v).catch(() => undefined);
        router.push('/onboarding/notify');
      }}
    />
  );
}

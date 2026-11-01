import { useLocalSearchParams, useRouter } from 'expo-router';
import { Department } from '../../features/onboarding/Department';

// S-03 학과·학년. S-11 프로필 "변경"에서 들어오면(from=settings) 저장 후 돌아간다.
export default function Screen() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const fromSettings = from === 'settings';
  return (
    <Department
      nextLabel={fromSettings ? '저장' : '다음'}
      onBack={() => router.back()}
      onNext={() => (fromSettings ? router.back() : router.push('/onboarding/notifications'))}
    />
  );
}

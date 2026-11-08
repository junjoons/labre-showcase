import { useRouter } from 'expo-router';
import { Department } from '../../features/onboarding/Department';

// S-03 학과·학년. 선택값은 아직 저장하지 않는다(저장 구현은 별도). 설정에서는 들어오지 않는다.
export default function Screen() {
  const router = useRouter();
  return (
    <Department onBack={() => router.back()} onNext={() => router.push('/onboarding/notify')} />
  );
}

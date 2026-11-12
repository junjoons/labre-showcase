import { useRouter } from 'expo-router';
import { useData } from '../../data';
import { startDemoFlow } from '../../features/onboarding/demo';
import { Connect } from '../../features/onboarding/Connect';

export default function Screen() {
  const router = useRouter();
  const data = useData();
  // 제공자 연결은 M2-06. 지금은 값을 받아 바로 다음 단계로 넘어가고 어디에도 남기지 않는다.
  return (
    <Connect
      onSubmit={() => router.push('/onboarding/department')}
      onSkip={() => router.push('/onboarding/department')}
      onDemo={async () => {
        const r = await startDemoFlow(true, data);
        if (r === 'started') router.push('/onboarding/department');
        return r === 'started';
      }}
      onBack={() => router.back()}
    />
  );
}

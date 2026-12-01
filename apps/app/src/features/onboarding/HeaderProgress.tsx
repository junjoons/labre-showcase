import { View } from 'react-native';
import { ProgressBar } from '../../components/input';
import { ONBOARDING_TOTAL } from './onboardingModel';

/** 뒤로 유리 버튼과 한 줄에 놓는 진행 막대. */
export function HeaderProgress({ step }: { step: number }) {
  return (
    <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
      <ProgressBar step={step} total={ONBOARDING_TOTAL} />
    </View>
  );
}

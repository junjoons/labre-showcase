import { useRouter } from 'expo-router';
import { Consent } from '../features/onboarding/ConsentScreen';
import { useConsent } from '../features/onboarding/ConsentContext';

// D-11 AI 데이터 공유 동의. 대화에서 첫 작업을 보낼 때와 설정 토글을 켤 때 연다. 동의하면 온 곳으로 돌아간다.
export default function Screen() {
  const router = useRouter();
  const { save } = useConsent();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Consent
      onAgree={async () => {
        await save(true);
        back();
      }}
      onLater={back}
    />
  );
}

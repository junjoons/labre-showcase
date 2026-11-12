import { useRouter } from 'expo-router';
import { TesterNotice } from '../features/onboarding/TesterNoticeScreen';

// D-117 테스터 안내 한 장. 첫 로그인 뒤 한 번(루트 레이아웃이 연다)과 설정 '테스트 안내 다시 보기'에서 연다.
export default function Screen() {
  const router = useRouter();
  return (
    <TesterNotice onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
  );
}

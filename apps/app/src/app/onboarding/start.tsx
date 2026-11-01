import { Link } from 'expo-router';
import { Placeholder } from '../_layout';

export default function Screen() {
  return (
    <>
      <Placeholder id="S-01" title="온보딩 시작" />
      <Link href="/onboarding/lms">다음</Link>
    </>
  );
}

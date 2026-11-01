import { Link } from 'expo-router';
import { Placeholder } from '../_layout';

export default function Screen() {
  return (
    <>
      <Placeholder id="S-02" title="LMS 연결" />
      <Link href="/onboarding/major">다음</Link>
    </>
  );
}

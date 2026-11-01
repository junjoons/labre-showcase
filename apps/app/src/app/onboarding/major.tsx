import { Link } from 'expo-router';
import { Placeholder } from '../_layout';

export default function Screen() {
  return (
    <>
      <Placeholder id="S-03" title="학과·학년" />
      <Link href="/onboarding/notifications">다음</Link>
    </>
  );
}

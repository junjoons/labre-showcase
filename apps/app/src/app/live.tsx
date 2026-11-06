import { useLocalSearchParams } from 'expo-router';
import { LiveScreen } from '../features/live/LiveScreen';

export default function Screen() {
  const { task } = useLocalSearchParams<{ task?: string }>();
  return <LiveScreen taskId={typeof task === 'string' ? task : undefined} />;
}

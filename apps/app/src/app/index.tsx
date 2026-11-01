import { Redirect } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { ChatScreen } from '../features/chat/ChatScreen';
import { PadBoard } from '../features/pad/PadBoard';
import { isPad } from '../features/pad/padModel';
import { useOnboarding } from './_layout';

export default function Home() {
  const { done } = useOnboarding();
  const { width } = useWindowDimensions();
  if (!done) return <Redirect href="/onboarding/start" />;
  return isPad(width) ? <PadBoard /> : <ChatScreen />;
}

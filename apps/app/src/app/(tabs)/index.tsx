import { Redirect } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { ChatScreen } from '../../features/chat/ChatScreen';
import { useOnboarding } from '../../features/onboarding/OnboardingContext';
import { PadBoard } from '../../features/pad/PadBoard';
import { isPad } from '../../features/pad/padModel';

export default function Home() {
  const { done } = useOnboarding();
  const { width } = useWindowDimensions();
  if (!done) return <Redirect href="/onboarding" />;
  return isPad(width) ? <PadBoard /> : <ChatScreen />;
}

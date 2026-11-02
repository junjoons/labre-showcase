import { Redirect } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { PadBoard } from '../features/pad/PadBoard';
import { isPad } from '../features/pad/padModel';

export default function Screen() {
  const { width } = useWindowDimensions();
  if (!isPad(width)) return <Redirect href="/" />;
  return <PadBoard />;
}

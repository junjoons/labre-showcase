import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { TOUCH_MIN } from '../../components/display';
import { Text, useTheme } from '../../theme';
import {
  MOCK_LIVE_HTML,
  agentRunning,
  nextMode,
  webviewTouchable,
  type LiveMode,
} from './liveModel';

export function LiveScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [mode, setMode] = useState<LiveMode>('watch');

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: 20, gap: 12 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="대화로"
        onPress={() => router.back()}
        style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
      >
        <Text style={{ color: colors.accentText }}>‹</Text>
      </Pressable>
      <Text size={34} style={{ fontWeight: '700' }} accessibilityRole="header">
        라이브 뷰
      </Text>
      <Text size={15} style={{ color: colors.fg2 }}>
        {agentRunning(mode) ? '보기 전용 · 에이전트가 작업 중' : '내가 조작 중 · 에이전트 멈춤'}
      </Text>
      <View
        pointerEvents={webviewTouchable(mode) ? 'auto' : 'none'}
        style={{ flex: 1, borderRadius: 12, overflow: 'hidden' }}
      >
        <WebView originWhitelist={['about:*']} source={{ html: MOCK_LIVE_HTML }} />
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => setMode(nextMode(mode))}
        style={{
          minHeight: TOUCH_MIN,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 12,
          backgroundColor: colors.fill,
        }}
      >
        <Text style={{ fontWeight: '700' }}>{mode === 'watch' ? '내가 할게' : '다시 맡길게'}</Text>
      </Pressable>
    </View>
  );
}

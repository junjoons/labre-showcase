import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { TOUCH_MIN } from '../../components/display';
import { Text, useTheme } from '../../theme';
import {
  MOCK_LIVE_FIELDS,
  MOCK_LIVE_TITLE,
  agentRunning,
  nextMode,
  webviewTouchable,
  type LiveMode,
} from './liveModel';
import { BackButton } from '../../components/BackButton';

// liveUrl이 없으면(목 모드) WKWebView 한글 깨짐 때문에 RN으로 그린다.
export function LiveScreen({ liveUrl }: { liveUrl?: string }) {
  const { colors } = useTheme();
  const router = useRouter();
  const [mode, setMode] = useState<LiveMode>('watch');

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: 20, gap: 12 }}>
      <BackButton />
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
        {liveUrl ? (
          <WebView source={{ uri: liveUrl }} />
        ) : (
          <View style={{ flex: 1, backgroundColor: colors.fill, padding: 24, gap: 8 }}>
            <Text size={20} style={{ fontWeight: '700' }}>
              {MOCK_LIVE_TITLE}
            </Text>
            {MOCK_LIVE_FIELDS.map((f) => (
              <View key={f.label} style={{ gap: 4 }}>
                <Text size={15}>{f.label}</Text>
                <Text size={16} style={{ padding: 8, backgroundColor: colors.bg, borderRadius: 8 }}>
                  {f.value}
                </Text>
              </View>
            ))}
          </View>
        )}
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

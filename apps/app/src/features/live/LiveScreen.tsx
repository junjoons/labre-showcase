import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { isKernelHost } from './liveAccess';
import { useHandoffLive } from './useHandoffLive';
import { Pressable, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Text, useTheme } from '../../theme';
import {
  MOCK_LIVE_FIELDS,
  MOCK_LIVE_TITLE,
  agentRunning,
  liveControls,
  nextMode,
  webviewTouchable,
  type LiveMode,
} from './liveModel';
import { supabaseTarget } from '../auth/appAuth';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Glass } from '../../components/glass';
import { SupabaseProvider, useData } from '../../data';
import { taskRunning } from '../chat/liveModel';
import { useLiveChat } from '../chat/useLiveChat';

// taskId와 supabase가 없으면(목 모드) WKWebView 한글 깨짐 때문에 RN으로 그린다.
export function LiveScreen({ taskId }: { taskId?: string }) {
  return taskId && supabaseTarget ? <HandoffLive taskId={taskId} /> : <MockLive taskId={taskId} />;
}

/** 시트 안 버튼(유리 위에 유리 없음: 일반 캡슐). 중지는 회색, 내가 할게는 초록 */
function SheetButton({
  title,
  primary,
  onPress,
}: {
  title: string;
  primary?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        flex: 1,
        minHeight: 50,
        borderRadius: 25,
        paddingHorizontal: 16,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: primary ? colors.accent : colors.fill,
      }}
    >
      <Text variant="headline" style={{ color: primary ? colors.accentFg : colors.fg }}>
        {title}
      </Text>
    </Pressable>
  );
}

/** 아래 시트(유리, 모서리 38, 가장자리 8 띄움): 중지·내가 할게. 단계 목록은 그리지 않는다(D-262) */
function LiveSheet({
  stop,
  takeOver,
  mine,
  onStop,
  onToggle,
}: {
  stop: boolean;
  takeOver: boolean;
  mine: boolean;
  onStop: () => void;
  onToggle: () => void;
}) {
  return (
    <Glass style={{ marginHorizontal: 8, marginBottom: 8, borderRadius: 38, padding: 20, gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {stop ? <SheetButton title="중지" onPress={onStop} /> : null}
        {takeOver ? (
          <SheetButton title={mine ? '다시 맡길게' : '내가 할게'} primary onPress={onToggle} />
        ) : null}
      </View>
    </Glass>
  );
}

function LiveLayout({ status, web, sheet }: { status: string; web: ReactNode; sheet: ReactNode }) {
  const { colors } = useTheme();
  return (
    <Screen>
      <ScreenHeader />
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 6, paddingBottom: 12, gap: 12 }}>
        <Text variant="largeTitle" style={{ fontWeight: '700' }} accessibilityRole="header">
          라이브 뷰
        </Text>
        <Text variant="subhead" style={{ color: colors.fg2 }}>
          {status}
        </Text>
        {web}
      </View>
      {sheet}
    </Screen>
  );
}

function HandoffLive({ taskId }: { taskId: string }) {
  const { colors } = useTheme();
  const router = useRouter();
  const data = useData();
  const live = data instanceof SupabaseProvider ? data : null;
  const snap = useLiveChat(data);
  const { state, load } = useHandoffLive(taskId);
  const controlling = state.phase === 'ready' && state.mode === 'control';
  const show = liveControls({
    screen: state.phase === 'ready',
    running: snap ? taskRunning(snap, taskId, Date.now()) : false,
  });
  return (
    <LiveLayout
      status={
        state.phase !== 'ready'
          ? state.phase === 'loading'
            ? '불러오는 중이에요'
            : '지금은 볼 화면이 없어요'
          : controlling
            ? '내가 조작 중 · 에이전트 멈춤'
            : '보기 전용 · 에이전트가 작업 중'
      }
      web={
        state.phase === 'ready' && show.box ? (
          <View
            style={{ flex: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.fill }}
          >
            <WebView
              source={{ uri: state.url }}
              originWhitelist={['https://*.onkernel.com']}
              onShouldStartLoadWithRequest={(r) => isKernelHost(r.url)}
              setSupportMultipleWindows={false}
              incognito
            />
          </View>
        ) : null
      }
      sheet={
        show.sheet ? (
          <LiveSheet
            stop={show.stop}
            takeOver={show.takeOver}
            mine={controlling}
            onStop={() => {
              void live?.cancelTask(taskId);
              if (router.canGoBack()) router.back();
            }}
            onToggle={() => void load(controlling ? 'view' : 'control')}
          />
        ) : null
      }
    />
  );
}

function MockLive({ taskId: _taskId }: { taskId?: string }) {
  const { colors } = useTheme();
  const router = useRouter();
  const [mode, setMode] = useState<LiveMode>('watch');

  return (
    <LiveLayout
      status={
        agentRunning(mode) ? '보기 전용 · 에이전트가 작업 중' : '내가 조작 중 · 에이전트 멈춤'
      }
      web={
        <View
          pointerEvents={webviewTouchable(mode) ? 'auto' : 'none'}
          style={{ flex: 1, borderRadius: 12, overflow: 'hidden' }}
        >
          <View style={{ flex: 1, backgroundColor: colors.fill, padding: 24, gap: 8 }}>
            <Text variant="title2" style={{ fontWeight: '700' }}>
              {MOCK_LIVE_TITLE}
            </Text>
            {MOCK_LIVE_FIELDS.map((f) => (
              <View key={f.label} style={{ gap: 4 }}>
                <Text variant="body">{f.label}</Text>
                <Text
                  variant="body"
                  style={{ padding: 8, backgroundColor: colors.bg, borderRadius: 8 }}
                >
                  {f.value}
                </Text>
              </View>
            ))}
          </View>
        </View>
      }
      sheet={
        <LiveSheet
          stop
          takeOver
          mine={mode === 'mine'}
          onStop={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          onToggle={() => setMode(nextMode(mode))}
        />
      }
    />
  );
}

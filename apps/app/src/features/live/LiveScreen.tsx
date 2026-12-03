import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { useHandoffLive } from './useHandoffLive';
import { AppState, Pressable, View } from 'react-native';
import { TOUCH_EVERY_MS, finishFlow, takeOverFlow } from './handoffFlow';
import { WebView } from 'react-native-webview';
import { TOUCH_MIN } from '../../components/display';
import { Icon } from '../../components/icons';
import { Text, useTheme } from '../../theme';
import {
  KEYBOARD_FOCUS_JS,
  MOCK_LIVE_FIELDS,
  MOCK_LIVE_TITLE,
  TAP_FOCUS_JS,
  agentRunning,
  liveControls,
  nextMode,
  webviewTouchable,
  type LiveMode,
  liveNavAllowed,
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
  disabled,
  onPress,
}: {
  title: string;
  primary?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        opacity: disabled ? 0.5 : 1,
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

/** 조작 모드에서 라이브 뷰 페이지 안 입력칸에 포커스를 줘 iOS 키보드를 띄운다(D-331) */
function KeyboardButton({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="키보드 열기"
      onPress={onPress}
      style={{
        alignSelf: 'center',
        minHeight: TOUCH_MIN,
        borderRadius: TOUCH_MIN / 2,
        paddingHorizontal: 18,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: colors.fill,
      }}
    >
      <Icon name="keyboard" size={20} color={colors.fg} />
      <Text variant="headline" style={{ color: colors.fg }}>
        키보드
      </Text>
    </Pressable>
  );
}

/** 아래 시트(유리, 모서리 38, 가장자리 8 띄움): 중지·내가 할게. 단계 목록은 그리지 않는다(D-262) */
function LiveSheet({
  stop,
  takeOver,
  mine,
  busy = false,
  onStop,
  onToggle,
}: {
  stop: boolean;
  takeOver: boolean;
  mine: boolean;
  /** 서버 응답을 기다리는 동안 두 번 누름을 막는다 */
  busy?: boolean;
  onStop: () => void;
  onToggle: () => void;
}) {
  return (
    <Glass style={{ marginHorizontal: 8, marginBottom: 8, borderRadius: 38, padding: 20, gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {stop ? <SheetButton title="중지" disabled={busy} onPress={onStop} /> : null}
        {takeOver ? (
          <SheetButton
            title={mine ? '다 했어요' : '내가 할게'}
            primary
            disabled={busy}
            onPress={onToggle}
          />
        ) : null}
      </View>
    </Glass>
  );
}

function LiveLayout({ status, web, sheet }: { status: string; web: ReactNode; sheet: ReactNode }) {
  const { colors } = useTheme();
  return (
    <Screen>
      <ScreenHeader title="라이브 뷰" />
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 6, paddingBottom: 12, gap: 12 }}>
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
  const webRef = useRef<ComponentRef<typeof WebView>>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const ready = state.phase === 'ready';
  // 화면이 뜨면 한 번, 보는 동안 앱이 활성일 때 2분마다 서버 시한을 다시 잰다(D-279)
  useEffect(() => {
    if (!ready) return;
    void data.handoffTouch(taskId);
    const t = setInterval(() => {
      if (AppState.currentState === 'active') void data.handoffTouch(taskId);
    }, TOUCH_EVERY_MS);
    return () => clearInterval(t);
  }, [ready, taskId, data]);
  const toggle = async (controlling: boolean) => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      if (controlling) {
        const r = await finishFlow(data, taskId);
        setNotice(r.notice);
        if (r.back) {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }
      } else {
        setNotice((await takeOverFlow(data, taskId, load)).notice);
      }
    } finally {
      setBusy(false);
    }
  };
  const controlling = state.phase === 'ready' && state.mode === 'control';
  const show = liveControls({
    screen: state.phase === 'ready',
    running: snap ? taskRunning(snap, taskId, Date.now()) : false,
  });
  return (
    <LiveLayout
      status={
        notice ??
        (state.phase !== 'ready'
          ? state.phase === 'loading'
            ? '불러오는 중이에요'
            : '지금은 볼 화면이 없어요'
          : controlling
            ? '내가 조작 중 · 에이전트 멈춤 · 칸을 누른 뒤 아래 키보드 버튼을 누르세요'
            : '보기 전용 · 에이전트가 작업 중')
      }
      web={
        state.phase === 'ready' && show.box ? (
          <>
            <View
              style={{
                flex: 1,
                borderRadius: 12,
                overflow: 'hidden',
                backgroundColor: colors.fill,
              }}
            >
              <WebView
                key={state.mode}
                ref={webRef}
                injectedJavaScript={controlling ? TAP_FOCUS_JS : undefined}
                source={{ uri: state.url }}
                originWhitelist={['https://*.onkernel.com', 'https://*.kernel.sh']}
                onShouldStartLoadWithRequest={(r) => liveNavAllowed(r.url, r.isTopFrame !== false)}
                allowsInlineMediaPlayback
                mediaPlaybackRequiresUserAction={false}
                keyboardDisplayRequiresUserAction={!controlling}
                setSupportMultipleWindows={false}
                incognito
              />
            </View>
            {controlling ? (
              <KeyboardButton onPress={() => webRef.current?.injectJavaScript(KEYBOARD_FOCUS_JS)} />
            ) : null}
          </>
        ) : null
      }
      sheet={
        show.sheet ? (
          <LiveSheet
            stop={show.stop}
            takeOver={show.takeOver}
            mine={controlling}
            busy={busy}
            onStop={() => {
              void live?.cancelTask(taskId);
              if (router.canGoBack()) router.back();
            }}
            onToggle={() => void toggle(controlling)}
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
          onToggle={() => {
            if (mode !== 'mine') return setMode(nextMode(mode));
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
        />
      }
    />
  );
}

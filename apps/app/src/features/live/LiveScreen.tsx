import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { useHandoffLive } from './useHandoffLive';
import { ActivityIndicator, AppState, Pressable, View } from 'react-native';
import { TOUCH_EVERY_MS, finishFlow, takeOverFlow } from './handoffFlow';
import { WebView } from 'react-native-webview';
import { TOUCH_MIN } from '../../components/display';
import { Icon } from '../../components/icons';
import { Text, useTheme } from '../../theme';
import {
  KEYBOARD_FOCUS_JS,
  LIVE_DEFAULT_TITLE,
  LOAD_TIMEOUT_MS,
  MOCK_LIVE_FIELDS,
  MOCK_LIVE_TITLE,
  MOCK_MINE_GUIDE,
  MOCK_WATCH_GUIDE,
  TAP_FOCUS_JS,
  agentRunning,
  coverNext,
  coverOf,
  liveControls,
  liveCoverKey,
  liveHandoffSummary,
  liveNavAllowed,
  loadTimedOut,
  nextMode,
  webviewTouchable,
  type LiveMode,
  type LiveView,
  type WebCover,
  type WebEvent,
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

/** 시트 안 버튼(유리 위에 유리 없음: 일반 캡슐). 중지는 회색(가로 1), 초록 자리는 가로 1.7 */
function SheetButton({
  title,
  primary,
  disabled,
  icon,
  onPress,
}: {
  title: string;
  primary?: boolean;
  disabled?: boolean;
  icon?: { name: 'check' | 'refresh'; size: number };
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
        flex: primary ? 1.7 : 1,
        minHeight: 50,
        borderRadius: 25,
        paddingHorizontal: 16,
        flexDirection: 'row',
        gap: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: primary ? colors.accent : colors.fill,
      }}
    >
      {icon ? (
        <Icon name={icon.name} size={icon.size} color={primary ? colors.accentFg : colors.fg} />
      ) : null}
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

const ACTION_ICON = {
  done: { name: 'check', size: 20 },
  retry: { name: 'refresh', size: 19 },
} as const;

/** 아래 시트(유리, 모서리 38, 가장자리 8 띄움): 중지 + 다음에 할 일 하나. 단계 목록은 그리지 않는다(D-262) */
function LiveSheet({
  stop,
  action,
  busy = false,
  onStop,
  onAction,
}: {
  stop: boolean;
  action: LiveView['action'];
  /** 서버 응답을 기다리는 동안 두 번 누름을 막는다 */
  busy?: boolean;
  onStop: () => void;
  onAction: () => void;
}) {
  const icon =
    action.kind === 'done'
      ? ACTION_ICON.done
      : action.kind === 'retry'
        ? ACTION_ICON.retry
        : undefined;
  return (
    <Glass style={{ marginHorizontal: 8, marginBottom: 8, borderRadius: 38, padding: 20, gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {stop ? <SheetButton title="중지" disabled={busy} onPress={onStop} /> : null}
        <SheetButton
          title={action.label}
          primary
          icon={icon}
          disabled={busy || action.disabled}
          onPress={onAction}
        />
      </View>
    </Glass>
  );
}

/** 머리 오른쪽 모드 캡슐(유리, 높이 30, 둥근 15, 가로 12, 점 8, 글자 14/600) */
function ModeCapsule({ capsule }: { capsule: NonNullable<LiveView['capsule']> }) {
  const { colors } = useTheme();
  const mine = capsule.tone === 'mine';
  return (
    <Glass
      style={{
        height: 30,
        borderRadius: 15,
        paddingHorizontal: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      }}
    >
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: mine ? colors.chgFg : colors.fg3,
        }}
      />
      <Text variant="tag" style={{ color: mine ? colors.chgFg : colors.fg }}>
        {capsule.label}
      </Text>
    </Glass>
  );
}

function LiveLayout({
  title,
  guide,
  capsule,
  web,
  sheet,
}: {
  title: string;
  guide: string;
  capsule?: LiveView['capsule'];
  web: ReactNode;
  sheet: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Screen>
      <ScreenHeader
        title="라이브 뷰"
        trailing={capsule ? <ModeCapsule capsule={capsule} /> : undefined}
      />
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 6, paddingBottom: 12, gap: 12 }}>
        <View style={{ gap: 4 }}>
          <Text variant="chatBodyStrong" style={{ color: colors.fg }}>
            {title}
          </Text>
          <Text variant="meta" style={{ color: colors.fg2 }}>
            {guide}
          </Text>
        </View>
        {web}
      </View>
      {sheet}
    </Screen>
  );
}

/** 칸: 1px 구분선 테두리, 안은 fill 바탕. 조작 모드는 테두리 2 accent */
function LiveBox({ outline, children }: { outline: boolean; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: colors.fill,
        borderWidth: outline ? 2 : 1,
        borderColor: outline ? colors.accent : colors.sep,
      }}
    >
      {children}
    </View>
  );
}

/** 칸 안 가운데 덮는 층(스피너·문구·실패·닫힘) */
function PanelCenter({ view }: { view: LiveView }) {
  const { colors } = useTheme();
  const spinning = view.panel === 'connecting' || view.panel === 'rendering';
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        padding: 24,
      }}
    >
      {spinning ? <ActivityIndicator color={colors.fg2} /> : null}
      {view.panel === 'failed' ? (
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="globe" size={24} color={colors.fg2} />
        </View>
      ) : null}
      <Text
        variant={spinning ? 'meta' : 'chatBodyStrong'}
        style={{ color: spinning ? colors.fg2 : colors.fg, textAlign: 'center' }}
      >
        {view.panelText}
      </Text>
      {view.panelSub ? (
        <Text variant="meta" style={{ color: colors.fg2, textAlign: 'center' }}>
          {view.panelSub}
        </Text>
      ) : null}
    </View>
  );
}

/** 화면 그리는 중 맨 위 진행 막대(높이 3, accent, 왼쪽부터 0~1) */
function ProgressBar({ progress }: { progress: number }) {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        height: 3,
        width: `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%`,
        backgroundColor: colors.accent,
      }}
    />
  );
}

function HandoffLive({ taskId }: { taskId: string }) {
  const router = useRouter();
  const data = useData();
  const live = data instanceof SupabaseProvider ? data : null;
  const snap = useLiveChat(data);
  const { state, load, retry } = useHandoffLive(taskId);
  const webRef = useRef<ComponentRef<typeof WebView>>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [cover, setCover] = useState<WebCover | null>(null);
  const ready = state.phase === 'ready';
  const coverKey = state.phase === 'ready' ? liveCoverKey(state.mode, state.gen) : null;
  const keyRef = useRef<string | null>(null);
  keyRef.current = coverKey;
  const web = coverKey ? coverOf(cover, coverKey) : null;
  const webStatus = web?.status;
  // 지난 WebView의 늦은 이벤트는 버린다
  const report = useCallback((key: string, ev: WebEvent) => {
    if (keyRef.current !== key) return;
    setCover((c) => coverNext(c, key, ev));
  }, []);
  // 화면이 뜨면 한 번, 보는 동안 앱이 활성일 때 2분마다 서버 시한을 다시 잰다(D-279)
  useEffect(() => {
    if (!ready) return;
    void data.handoffTouch(taskId);
    const t = setInterval(() => {
      if (AppState.currentState === 'active') void data.handoffTouch(taskId);
    }, TOUCH_EVERY_MS);
    return () => clearInterval(t);
  }, [ready, taskId, data]);
  // 첫 onLoadEnd가 LOAD_TIMEOUT_MS 안에 안 오면 못 불러옴. 화면을 떠나거나 다시 시도하거나 불러오면 정리한다
  useEffect(() => {
    if (!coverKey || webStatus !== 'loading') return;
    const startedAt = Date.now();
    let t: ReturnType<typeof setTimeout>;
    const arm = (ms: number) => {
      t = setTimeout(() => {
        const now = Date.now();
        if (loadTimedOut(startedAt, now, false)) report(coverKey, { type: 'fail', timeout: true });
        else arm(Math.max(1, LOAD_TIMEOUT_MS - (now - startedAt)));
      }, ms);
    };
    arm(LOAD_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [coverKey, webStatus, report]);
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
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const controlling = state.phase === 'ready' && state.mode === 'control';
  const show = liveControls({
    phase: state.phase,
    mode: state.phase === 'ready' ? state.mode : undefined,
    web: webStatus,
    running: snap ? taskRunning(snap, taskId, Date.now()) : false,
    notice,
    summary: liveHandoffSummary(snap ?? null, taskId),
  });
  const onAction = () => {
    if (show.action.kind === 'takeOver') void toggle(false);
    else if (show.action.kind === 'done') void toggle(true);
    else if (show.action.kind === 'retry') {
      setNotice(null);
      void retry();
    } else goBack();
  };
  return (
    <LiveLayout
      title={show.title}
      guide={show.guide}
      capsule={show.capsule}
      web={
        <>
          <LiveBox outline={show.outline}>
            {state.phase === 'ready' && coverKey && show.panel !== 'failed' ? (
              <View style={{ flex: 1, opacity: webStatus === 'loaded' ? 1 : 0 }}>
                <WebView
                  key={coverKey}
                  ref={webRef}
                  style={{ flex: 1, backgroundColor: 'transparent' }}
                  injectedJavaScript={controlling ? TAP_FOCUS_JS : undefined}
                  source={{ uri: state.url }}
                  originWhitelist={['https://*.onkernel.com', 'https://*.kernel.sh']}
                  onShouldStartLoadWithRequest={(r) =>
                    liveNavAllowed(r.url, r.isTopFrame !== false)
                  }
                  onLoadStart={() => report(coverKey, { type: 'start' })}
                  onLoadProgress={(e) =>
                    report(coverKey, { type: 'progress', progress: e.nativeEvent.progress })
                  }
                  onLoadEnd={() => report(coverKey, { type: 'end' })}
                  onError={() => report(coverKey, { type: 'fail' })}
                  onHttpError={() => report(coverKey, { type: 'fail' })}
                  onContentProcessDidTerminate={() => report(coverKey, { type: 'fail' })}
                  allowsInlineMediaPlayback
                  mediaPlaybackRequiresUserAction={false}
                  keyboardDisplayRequiresUserAction={!controlling}
                  setSupportMultipleWindows={false}
                  incognito
                />
              </View>
            ) : null}
            {show.panel === 'rendering' ? <ProgressBar progress={web?.progress ?? 0} /> : null}
            {show.panel !== 'remote' ? <PanelCenter view={show} /> : null}
          </LiveBox>
          {show.keyboard ? (
            <KeyboardButton onPress={() => webRef.current?.injectJavaScript(KEYBOARD_FOCUS_JS)} />
          ) : null}
        </>
      }
      sheet={
        <LiveSheet
          stop={show.stop}
          action={show.action}
          busy={busy}
          onStop={() => {
            void live?.cancelTask(taskId);
            if (router.canGoBack()) router.back();
          }}
          onAction={onAction}
        />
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
      title={LIVE_DEFAULT_TITLE}
      guide={agentRunning(mode) ? MOCK_WATCH_GUIDE : MOCK_MINE_GUIDE}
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
          action={
            mode === 'mine'
              ? { kind: 'done', label: '다 했어요', disabled: false }
              : { kind: 'takeOver', label: '내가 할게', disabled: false }
          }
          onStop={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          onAction={() => {
            if (mode !== 'mine') return setMode(nextMode(mode));
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
        />
      }
    />
  );
}

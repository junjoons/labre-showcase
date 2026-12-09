import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, Settings, TextInput, useWindowDimensions, View } from 'react-native';
import type { AccountSiteKey } from '../../../../../packages/shared/src/account-sites';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inputTextProps, useTheme } from '../../theme';
import { Glass } from '../../components/glass';
import { Icon } from '../../components/icons';
import { AccountPickerSheet } from './AccountPickerSheet';
import type { AccountCardTarget } from './accountPickerModel';
import { MODAL_HAS_DISMISS_CALLBACK, PlusMenu } from './PlusMenu';
import { plusMenuLabel, plusPress, type PlusMenuKey } from './plusMenuModel';
import {
  composerControls,
  composerEmptyHeight,
  composerMetrics,
  textToSend,
} from './composerLogic';

const BTN = 34;
const BTN_INSET = 8;
/** 캡슐 좌우 바깥 여백. 탭 바 캡슐(좌우 20)과 가장자리를 맞춘다(D-159). */
export const COMPOSER_SIDE = 20;
/** 캡슐 아래와 탭 바(키보드가 오르면 키보드) 사이 간격 */
const GAP_BELOW = 12;

// 전송은 버튼으로만 한다. 멀티라인 입력의 엔터는 줄바꿈이라, 한글 IME 조합 확정 엔터가 전송되지 않는다.
// 높이(D-159, 주인 11/14): 빈 칸·한 줄은 늘 한 줄 높이(50)이고, 줄이 늘 때만 입력칸이 글 높이만큼 스스로 한 줄씩 커진다(최대 6줄, 그 뒤는 안에서 스크롤).
//   포커스·키보드로 높이를 바꾸지 않는다(예전에는 키보드가 오르면 빈 칸도 3줄로 펼쳤다).
//   빈 칸은 높이를 한 줄로 못 박는다(D-237, composerEmptyHeight): JS로 비우면 Fabric이 이전 글 높이를 그대로 쓴다.
// 유리 규칙(D-88): GlassView에 opacity 애니메이션·overflow hidden을 걸지 않는다.
// 모양(D-159, 피클 레퍼런스): 가로로 긴 유리 캡슐 하나. 왼쪽 안에 +(파일 첨부를 바로 연다, 늘 보임), 오른쪽 안 아래에 보내기 원.
//   캡슐은 화면 좌우 여백이 같다. 묶음 전체는 투명해서 뒤로 대화가 지나간다(ChatScreen이 목록 위에 띄운다).

export function Composer({
  onSend,
  onAttach,
  attachment,
  canCallAccount = false,
  connectedSiteKeys = [],
  onCallAccountCard,
}: {
  onSend: (text: string) => void;
  /** 있으면 + 가 파일 첨부를 연다(Supabase 모드). 없으면(목 모드) + 는 비활성으로 자리만 지킨다. */
  onAttach?: () => void;
  attachment?: string;
  /** 계정 연결이 되는 상태(금고가 묶인 실제 대화). 참이고 첨부가 없으면 + 가 메뉴를 연다(D-623). */
  canCallAccount?: boolean;
  /** 이미 연결된 목록 사이트 키(시트의 '연결됨' 표시) */
  connectedSiteKeys?: readonly AccountSiteKey[];
  /** 시트에서 고른 사이트·주소를 위로 알린다. 카드를 대화에 올리는 쓰기는 D-624가 한다. */
  onCallAccountCard?: (target: AccountCardTarget) => void;
}) {
  const { colors } = useTheme();
  const input = inputTextProps('chatBody');
  // QA 빌드 전용: launch arg `-qaComposer focus|one|multi` 로 포커스 상태를 연다. 일반 번들에는 들어가지 않는다.
  const qa =
    process.env.EXPO_PUBLIC_QA === '1'
      ? (require('./qaChatFixture') as typeof import('./qaChatFixture')).readQaComposer((k) =>
          Settings.get(k),
        )
      : null;
  // QA 빌드 전용(D-623): -qaChatCard plus-menu|picker|picker-address 는 메뉴·시트를 연 채로 시작한다(가짜 값만).
  const qaPick =
    process.env.EXPO_PUBLIC_QA === '1'
      ? (require('./qaChatFixture') as typeof import('./qaChatFixture')).readQaPickerScene((k) =>
          Settings.get(k),
        )
      : null;
  const [text, setText] = useState(qa?.text ?? '');
  const { fontScale } = useWindowDimensions();
  const metrics = composerMetrics(fontScale);
  const insets = useSafeAreaInsets();
  const controls = composerControls({ text, canAttach: !!onAttach, attachment });
  const accountOk = canCallAccount || qaPick !== null;
  const plusInput = { canAttach: !!onAttach, canCallAccount: accountOk, attachment };
  const plusLabel = plusMenuLabel(plusInput) ?? controls.plus.label;
  const { height: windowHeight } = useWindowDimensions();
  const capsule = useRef<ComponentRef<typeof View>>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [pickerKey, setPickerKey] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(qaPick === 'picker' || qaPick === 'picker-address');
  // 메뉴 Modal이 완전히 내려간 뒤에 할 일(파일 선택·시트). 겹쳐 열리면 iOS가 뒤의 것을 버린다.
  const afterMenu = useRef<(() => void) | null>(null);

  const openMenu = () => capsule.current?.measureInWindow((x, y) => setMenu({ x, y }));
  const pressPlus = () => {
    const what = plusPress(plusInput);
    if (what === 'menu') openMenu();
    else if (what === 'attach') (onAttach ?? noop)();
  };
  const openPicker = () => {
    setPickerKey((k) => k + 1);
    setPickerOpen(true);
  };
  const selectMenu = (key: PlusMenuKey) => {
    afterMenu.current = key === 'attach' ? (onAttach ?? noop) : openPicker;
    setMenu(null);
    if (!MODAL_HAS_DISMISS_CALLBACK) runAfterMenu();
  };
  const runAfterMenu = () => {
    const next = afterMenu.current;
    afterMenu.current = null;
    next?.();
  };
  const pickAccount = (target: AccountCardTarget) => {
    setPickerOpen(false);
    onCallAccountCard?.(target);
  };
  // QA 장면 plus-menu: 입력창 위치를 잰 뒤 메뉴를 연다.
  useEffect(() => {
    if (qaPick !== 'plus-menu') return;
    const t = setTimeout(openMenu, 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 처음 한 번만
  }, []);

  const send = () => {
    if (!controls.send.enabled) return;
    onSend(textToSend(text));
    setText('');
  };
  // QA 장면 sent(D-237): 미리 채운 두 줄 글을 스스로 보내 '보낸 직후 빈 입력창' 높이를 캡처한다.
  useEffect(() => {
    if (!qa?.autoSend) return;
    const t = setTimeout(() => {
      onSend(textToSend(qa.text));
      setText('');
    }, 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 처음 한 번만
  }, []);
  // + 와 보내기는 한 줄 캡슐의 세로 가운데. 여러 줄이면 아래에 붙어 있다.
  const btnBottom = (metrics.min - BTN) / 2;
  return (
    <View
      pointerEvents="box-none"
      style={{
        paddingHorizontal: COMPOSER_SIDE,
        paddingTop: 12,
        // 키보드가 올라올 때 이 여백(탭 바·홈 인디케이터 영역)은 묶음 이동(stickyTranslateY)이 되돌려 준다.
        paddingBottom: GAP_BELOW + insets.bottom,
      }}
    >
      <View ref={capsule} collapsable={false}>
        <Glass style={{ minHeight: metrics.min, borderRadius: metrics.min / 2 }}>
          <TextInput
            accessibilityLabel="메시지"
            placeholder="Labre에게 묻기"
            placeholderTextColor={colors.fg3}
            value={text}
            onChangeText={setText}
            autoFocus={qa !== null}
            multiline
            submitBehavior="newline"
            {...input}
            style={[
              input.style,
              {
                paddingLeft: BTN_INSET + BTN + 6,
                paddingRight: BTN_INSET * 2 + BTN,
                paddingTop: metrics.pad,
                paddingBottom: metrics.pad,
                minHeight: metrics.min,
                maxHeight: metrics.max,
                // 빈 칸은 한 줄로 못 박는다(D-237): 보낸 뒤 이전 글의 측정값이 남아 두 줄 높이로 뜨던 버그.
                height: composerEmptyHeight(text, metrics),
                color: colors.fg,
              },
            ]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={plusLabel}
            accessibilityState={{ disabled: !controls.plus.enabled }}
            disabled={!controls.plus.enabled}
            onPress={pressPlus}
            hitSlop={5}
            style={{
              position: 'absolute',
              left: BTN_INSET,
              bottom: btnBottom,
              width: BTN,
              height: BTN,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon
              name={controls.plus.icon}
              size={24}
              color={
                !controls.plus.enabled
                  ? colors.fg3
                  : controls.plus.icon === 'check'
                    ? colors.accentText
                    : colors.fg
              }
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="보내기"
            accessibilityState={{ disabled: !controls.send.enabled }}
            disabled={!controls.send.enabled}
            onPress={send}
            hitSlop={5}
            style={{
              position: 'absolute',
              right: BTN_INSET,
              bottom: btnBottom,
              width: BTN,
              height: BTN,
              borderRadius: BTN / 2,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.accent,
              opacity: controls.send.dimmed ? 0.35 : 1,
            }}
          >
            <Icon name="arrow-up" size={18} color={colors.accentFg} />
          </Pressable>
        </Glass>
      </View>
      <PlusMenu
        visible={menu !== null}
        anchor={menu ?? { x: 0, y: 0 }}
        windowHeight={windowHeight}
        onSelect={selectMenu}
        onClose={() => setMenu(null)}
        onDismissed={runAfterMenu}
      />
      <AccountPickerSheet
        key={pickerKey}
        visible={pickerOpen}
        connectedSiteKeys={qaPick !== null ? QA_CONNECTED : connectedSiteKeys}
        onPick={pickAccount}
        onClose={() => setPickerOpen(false)}
        qaAddress={qaPick === 'picker-address' ? QA_FAKE_LINK : undefined}
      />
    </View>
  );
}

const noop = () => undefined;
// QA 장면용 가짜 값(D-623). 실제 계정·링크가 아니다.
const QA_CONNECTED: readonly AccountSiteKey[] = ['hanyang'];
const QA_FAKE_LINK = 'https://www.dbpia.co.kr/member/login?ret=%2Fpd';

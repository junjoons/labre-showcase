import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Glass } from '../../components/glass';
import { Icon } from '../../components/icons';
import { Text, useTheme } from '../../theme';
import { PLUS_MENU_ITEMS, PLUS_MENU_METRICS, type PlusMenuKey } from './plusMenuModel';

// 공용 icons.tsx에 없는 열쇠 선 아이콘(24×24 격자). 공용 파일은 고치지 않고 여기 둔다.
function KeyGlyph({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden>
      <Path
        d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={16.5} cy={7.5} r={1} fill={color} />
    </Svg>
  );
}

/**
 * 입력창 + 메뉴(시안 E6). 입력창 왼쪽 위에 뜨는 유리 메뉴.
 * 입력창 묶음은 화면 아래 한 칸이라 메뉴가 그 밖으로 나가면 iOS에서 눌림이 안 닿는다. 그래서 투명 Modal 위에 그리고
 * 바깥(투명 바탕)을 누르면 닫는다. anchor는 입력창 캡슐의 왼쪽 끝(left)과 윗면의 화면 위치다.
 * 다른 화면(파일 선택·시트)은 이 Modal이 완전히 내려간 뒤(onDismissed) 열어야 겹쳐 열리지 않는다.
 */
export function PlusMenu({
  visible,
  anchor,
  windowHeight,
  onSelect,
  onClose,
  onDismissed,
}: {
  visible: boolean;
  /** 입력창 캡슐의 왼쪽 x와 윗면 y(창 기준) */
  anchor: { x: number; y: number };
  windowHeight: number;
  onSelect: (key: PlusMenuKey) => void;
  onClose: () => void;
  /** Modal이 완전히 닫힌 뒤(iOS) */
  onDismissed: () => void;
}) {
  const { colors } = useTheme();
  const m = PLUS_MENU_METRICS;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      onDismiss={onDismissed}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="메뉴 닫기"
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          left: anchor.x,
          bottom: Math.max(0, windowHeight - anchor.y + m.lift),
          width: m.width,
        }}
      >
        <Glass style={{ borderRadius: m.radius, padding: m.pad, gap: m.itemGap }}>
          {PLUS_MENU_ITEMS.map((item) => (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={item.sub ? `${item.label}, ${item.sub}` : item.label}
              onPress={() => onSelect(item.key)}
              style={({ pressed }) => ({
                minHeight: m.itemMinHeight,
                borderRadius: m.itemRadius,
                paddingHorizontal: m.itemPadX,
                paddingVertical: 8,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                backgroundColor: pressed ? colors.fill : 'transparent',
              })}
            >
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                {item.icon === 'key' ? (
                  <KeyGlyph size={m.iconSize} color={colors.fg} />
                ) : (
                  <Icon name="paperclip" size={m.iconSize} color={colors.fg} />
                )}
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                <Text
                  variant="chatBody"
                  style={{ fontWeight: '500', lineHeight: 22, color: colors.fg }}
                >
                  {item.label}
                </Text>
                {item.sub ? (
                  <Text
                    variant="footnote"
                    style={{ fontSize: 13, lineHeight: 17, color: colors.fg2 }}
                  >
                    {item.sub}
                  </Text>
                ) : null}
              </View>
              {item.tag ? (
                <View
                  style={{
                    borderRadius: 5,
                    backgroundColor: colors.accentSoft,
                    paddingHorizontal: 6,
                    paddingVertical: 2,
                  }}
                >
                  <Text
                    variant="tabLabel"
                    style={{
                      fontSize: 11,
                      lineHeight: 14,
                      fontWeight: '700',
                      color: colors.accentText,
                    }}
                  >
                    {item.tag}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          ))}
        </Glass>
      </View>
    </Modal>
  );
}

/** Modal onDismiss는 iOS에서만 온다. 그 밖에서는 닫는 즉시 다음 일을 해도 된다. */
export const MODAL_HAS_DISMISS_CALLBACK = Platform.OS === 'ios';

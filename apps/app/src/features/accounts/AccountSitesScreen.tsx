import { useEffect, useState, type ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import type { AccountSiteKey } from '../../../../../packages/shared/src/account-sites';
import { Glass } from '../../components/glass';
import { Icon } from '../../components/icons';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { inputTextProps, SPACE, Text, useTheme } from '../../theme';
import { AccountRow } from './AccountRow';
import { PICKER_CATEGORIES, ROW_ADDRESS, ROW_ADDRESS_SUB, ROW_CONNECT_SITE } from './accountsCopy';
import { shortSiteTasks, type PickerCategory, type SitePickerRow } from './accountsListModel';
import { SectionHeader } from './parts';
import { PARTS_METRICS, SITE_ICON_SIZES } from './partsModel';
import { SiteIcon } from './SiteIcon';

export interface AccountSitesScreenProps {
  rows: SitePickerRow[];
  category: PickerCategory;
  query: string;
  onCategory: (category: PickerCategory) => void;
  onQuery: (query: string) => void;
  onPick: (siteKey: AccountSiteKey) => void;
  onOpenAddress: () => void;
  onBack: () => void;
}

const SITES_SUBTITLE = '고르면 아이디·비밀번호만 넣으면 돼요';
const SECTION_POPULAR = '자주 쓰는 사이트';
const SEARCH_PLACEHOLDER = '사이트 이름이나 주소';
const SEARCH_A11Y_LABEL = '사이트 검색';
const CLEAR_A11Y_LABEL = '지우기';

const COMPACT_HEIGHT_LIMIT = 700;
const CHIP_HEIGHT = 34;
const CHIP_PAD_X = 11;
const CHIP_HIT_SLOP = { top: 5, bottom: 5, left: 2, right: 2 } as const;
const SEARCH_HEIGHT = 50;
const SEARCH_RADIUS = 25;
const SEARCH_BOTTOM = 30;
const SEARCH_ICON_SIZE = 20;
const SEARCH_CLEAR_SIZE = 36;
const LIST_BOTTOM_CLEARANCE = 120;

// 공용 icons.tsx에 없는 검색 선 아이콘(24×24 격자). 공용 파일은 고치지 않고 여기 둔다.
function SearchIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden>
      <Circle cx={11} cy={11} r={8} stroke={color} strokeWidth={2} />
      <Path
        d="m21 21-4.3-4.3"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** 36×36 fill 모서리 10 아이콘 칸(cit). */
function GlobeIconTile({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const spec = SITE_ICON_SIZES.list;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: spec.size,
        height: spec.size,
        borderRadius: spec.radius,
        backgroundColor: colors.fill,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {children}
    </View>
  );
}

/**
 * 목록에서 사이트 고르기 화면(시안 C5, 순수 UI).
 * 분류 칩·자주 쓰는 사이트 줄·목록에 없는 사이트 줄·아래 떠 있는 유리 검색으로 이루어진다.
 */
export function AccountSitesScreen({
  rows,
  category,
  query,
  onCategory,
  onQuery,
  onPick,
  onOpenAddress,
  onBack,
}: AccountSitesScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const isCompact = windowHeight <= COMPACT_HEIGHT_LIMIT;
  const searchText = inputTextProps('chatBody');

  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const onShow = (e: { endCoordinates: { height: number } }) => {
      setKeyboardHeight(e.endCoordinates.height);
    };
    const onHide = () => setKeyboardHeight(0);

    const subs = [
      Keyboard.addListener('keyboardWillShow', onShow),
      Keyboard.addListener('keyboardDidShow', onShow),
      Keyboard.addListener('keyboardWillHide', onHide),
      Keyboard.addListener('keyboardDidHide', onHide),
    ];
    return () => {
      for (const s of subs) s.remove();
    };
  }, []);

  const headPaddingTop = isCompact ? SPACE.xs : 10;
  const searchBottomPad = keyboardHeight > 0 ? SPACE.m : Math.max(insets.bottom, SEARCH_BOTTOM);

  return (
    <Screen tone="bg" bottom={false}>
      <ScreenHeader onPress={onBack} />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={{
          paddingTop: headPaddingTop,
          paddingBottom: Math.max(insets.bottom, 0) + LIST_BOTTOM_CLEARANCE + keyboardHeight,
        }}
      >
        <View style={{ paddingHorizontal: PARTS_METRICS.screenX }}>
          <Text variant="title1" accessibilityRole="header" style={{ color: colors.fg }}>
            {ROW_CONNECT_SITE}
          </Text>
          <Text variant="meta" style={{ color: colors.fg2, marginTop: SPACE.xs }}>
            {SITES_SUBTITLE}
          </Text>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: SPACE.s,
            marginTop: SPACE.l,
            paddingHorizontal: PARTS_METRICS.screenX,
          }}
        >
          {PICKER_CATEGORIES.map((item) => {
            const selected = item.key === category;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                accessibilityState={{ selected }}
                hitSlop={CHIP_HIT_SLOP}
                onPress={() => onCategory(item.key)}
                style={({ pressed }) => ({
                  minHeight: CHIP_HEIGHT,
                  paddingHorizontal: CHIP_PAD_X,
                  borderRadius: PARTS_METRICS.capsuleRadius,
                  backgroundColor: selected ? colors.fg : colors.fill,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 1,
                  opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
                })}
              >
                <Text
                  variant="tag"
                  numberOfLines={1}
                  style={{ color: selected ? colors.bg : colors.fg }}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {rows.length > 0 ? (
          <View>
            <SectionHeader title={SECTION_POPULAR} />
            {rows.map((row) => (
              <AccountRow
                key={row.siteKey}
                icon={<SiteIcon site={row.siteKey} size="list" label={row.name} />}
                title={row.name}
                sub={shortSiteTasks(row.siteKey)}
                right={{ kind: 'add' }}
                chevron={false}
                onPress={() => onPick(row.siteKey)}
                divider
              />
            ))}
          </View>
        ) : null}

        <View style={rows.length === 0 ? { marginTop: SPACE.l } : undefined}>
          <AccountRow
            icon={
              <GlobeIconTile>
                <Icon name="globe" size={18} color={colors.fg2} />
              </GlobeIconTile>
            }
            title={ROW_ADDRESS}
            sub={ROW_ADDRESS_SUB}
            chevron
            onPress={onOpenAddress}
            divider={false}
          />
        </View>
      </ScrollView>

      <KeyboardAvoidingView
        pointerEvents="box-none"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
        }}
      >
        <View
          pointerEvents="box-none"
          style={{
            paddingHorizontal: PARTS_METRICS.screenX,
            paddingBottom: searchBottomPad,
          }}
        >
          <Glass
            style={{
              height: SEARCH_HEIGHT,
              borderRadius: SEARCH_RADIUS,
              flexDirection: 'row',
              alignItems: 'center',
              paddingLeft: SPACE.l,
              paddingRight: query.length > 0 ? SPACE.xs : SPACE.l,
              gap: SPACE.s,
            }}
          >
            <SearchIcon size={SEARCH_ICON_SIZE} color={colors.fg3} />
            <TextInput
              accessibilityLabel={SEARCH_A11Y_LABEL}
              placeholder={SEARCH_PLACEHOLDER}
              placeholderTextColor={colors.fg3}
              value={query}
              onChangeText={onQuery}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              multiline={false}
              {...searchText}
              style={{ ...searchText.style, flex: 1, height: '100%', color: colors.fg }}
            />
            {query.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={CLEAR_A11Y_LABEL}
                onPress={() => onQuery('')}
                style={({ pressed }) => ({
                  width: SEARCH_CLEAR_SIZE,
                  height: SEARCH_CLEAR_SIZE,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
                })}
              >
                <Icon name="circle-x" size={18} color={colors.fg3} strokeWidth={2} />
              </Pressable>
            ) : null}
          </Glass>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

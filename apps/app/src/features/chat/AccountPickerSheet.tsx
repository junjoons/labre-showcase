import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import {
  ACCOUNT_SITES,
  type AccountSiteKey,
} from '../../../../../packages/shared/src/account-sites';
import { StatusTag } from '../../components/display';
import { Icon } from '../../components/icons';
import { inputTextProps, Text, useTheme } from '../../theme';
import { AccountSheet } from '../accounts/AccountSheet';
import {
  ADDRESS_LISTED_NOTE,
  ADDRESS_TRIMMED_NOTE,
  addressOriginLine,
} from '../accounts/addressScreenModel';
import { PARTS_METRICS, SITE_ICON_SIZES } from '../accounts/partsModel';
import { SiteIcon } from '../accounts/SiteIcon';
import { AddressField } from '../vault/AddressField';
import { ADDRESS_FIELD, FIELD_LOOK } from '../vault/loginFieldsModel';
import {
  PICKER_ADDRESS_A11Y,
  PICKER_ADDRESS_DESC,
  PICKER_ADDRESS_ROW,
  PICKER_ADDRESS_ROW_SUB,
  PICKER_BACK,
  PICKER_CONNECTED_TAG,
  PICKER_DESC,
  PICKER_OPEN_CARD,
  PICKER_TITLE,
  pickerAddressState,
  pickerOpenTarget,
  pickerRows,
  type AccountCardTarget,
} from './accountPickerModel';

/**
 * 사이트 고르기 시트(시안 E7). 앱 시트 틀(AccountSheet) 안에 줄 목록과 주소 입력 두 모습을 둔다.
 * 이 컴포넌트에는 금고·값 코드가 없다. 고른 사이트나 주소는 onPick(target)으로 위에 알리기만 한다.
 * 열 때마다 새로 시작하도록 부모가 key를 바꿔 건다.
 */
export function AccountPickerSheet({
  visible,
  connectedSiteKeys,
  onPick,
  onClose,
  qaAddress,
}: {
  visible: boolean;
  connectedSiteKeys: readonly AccountSiteKey[];
  onPick: (target: AccountCardTarget) => void;
  onClose: () => void;
  /** QA 빌드 전용: 주소 입력 상태로 열고 이 가짜 링크가 입력된 채로 둔다 */
  qaAddress?: string;
}) {
  const { colors } = useTheme();
  const [mode, setMode] = useState<'list' | 'address'>(
    qaAddress !== undefined ? 'address' : 'list',
  );
  const [text, setText] = useState(qaAddress ?? '');
  const rows = useMemo(() => pickerRows(connectedSiteKeys), [connectedSiteKeys]);
  const address = pickerAddressState(text);
  const target = pickerOpenTarget(address);

  if (mode === 'address') {
    return (
      <AccountSheet
        visible={visible}
        title={PICKER_TITLE}
        description={PICKER_ADDRESS_DESC}
        dismissOnBackdrop
        onDismiss={onClose}
        keyboardAware
        primary={{
          label: PICKER_OPEN_CARD,
          tone: 'primary',
          disabled: target === null,
          onPress: () => {
            if (target) onPick(target);
          },
        }}
        secondary={{
          label: PICKER_BACK,
          tone: 'ghost',
          onPress: () => {
            setText('');
            setMode('list');
          },
        }}
      >
        <View style={{ marginTop: 16 }}>
          {qaAddress !== undefined ? (
            <QaPrefilledAddress value={qaAddress} onTextChange={setText} />
          ) : (
            <AddressField onTextChange={setText} />
          )}
          {address.kind === 'error' ? (
            <Text
              variant="footnote"
              accessibilityRole="alert"
              style={{ color: colors.destructive, marginTop: 8 }}
            >
              {address.message}
            </Text>
          ) : null}
          {address.kind === 'preview' ? (
            <View
              style={{
                marginTop: 12,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: colors.sep,
                backgroundColor: colors.surface,
                paddingVertical: 12,
                paddingHorizontal: 14,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <SiteIcon
                site={address.listedSite ?? 'custom'}
                size="m"
                label={
                  address.listedSite
                    ? ACCOUNT_SITES[address.listedSite].label
                    : address.displayDomain
                }
              />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text
                  variant="bodyStrong"
                  style={{ fontWeight: '700', lineHeight: 25, color: colors.fg }}
                >
                  {address.listedSite
                    ? ACCOUNT_SITES[address.listedSite].label
                    : address.displayDomain}
                </Text>
                <Text variant="footnote" plain style={{ color: colors.fg2 }}>
                  {address.listedSite ? ADDRESS_LISTED_NOTE : addressOriginLine(address.origin)}
                </Text>
                {!address.listedSite && address.trimmed ? (
                  <Text variant="footnote" style={{ color: colors.accentText }}>
                    {ADDRESS_TRIMMED_NOTE}
                  </Text>
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      </AccountSheet>
    );
  }

  // 줄 안쪽 좌우 14가 시트 안쪽 22 글자 줄에 맞도록 줄을 14만큼 내민다.
  const bleed = -PARTS_METRICS.cardRowX;
  return (
    <AccountSheet
      visible={visible}
      title={PICKER_TITLE}
      description={PICKER_DESC}
      dismissOnBackdrop
      onDismiss={onClose}
    >
      <View style={{ marginTop: 14, marginHorizontal: bleed }}>
        {rows.map((row) => (
          <PickerRowView
            key={row.siteKey}
            icon={<SiteIcon site={row.siteKey} size="list" label={row.name} />}
            title={row.name}
            sub={row.sub}
            a11yLabel={row.a11yLabel}
            right={
              row.connected ? (
                <StatusTag tone="accent">{PICKER_CONNECTED_TAG}</StatusTag>
              ) : (
                <PlusCircle />
              )
            }
            onPress={row.pressable ? () => onPick({ kind: 'site', site: row.siteKey }) : undefined}
            divider
          />
        ))}
        <PickerRowView
          icon={<GlobeTile />}
          title={PICKER_ADDRESS_ROW}
          sub={PICKER_ADDRESS_ROW_SUB}
          a11yLabel={PICKER_ADDRESS_A11Y}
          right={
            <Icon name="chevron-right" size={PARTS_METRICS.chevronIconSize} color={colors.fg3} />
          }
          onPress={() => setMode('address')}
          divider={false}
        />
      </View>
    </AccountSheet>
  );
}

/** 시트 안 줄(높이 66). 줄 하나가 한 접근성 요소이고 글은 '<이름>, <연결됨 또는 연결하기>'다. */
function PickerRowView({
  icon,
  title,
  sub,
  right,
  a11yLabel,
  onPress,
  divider,
}: {
  icon: ReactNode;
  title: string;
  sub: string;
  right: ReactNode;
  a11yLabel: string;
  onPress?: () => void;
  divider: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessible
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: PARTS_METRICS.rowMinHeight,
        paddingHorizontal: PARTS_METRICS.cardRowX,
        paddingVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
        opacity: pressed && onPress ? PARTS_METRICS.pressOpacity : 1,
      })}
    >
      <View accessibilityElementsHidden style={{ marginRight: 12, flexShrink: 0 }}>
        {icon}
      </View>
      <View
        accessibilityElementsHidden
        style={{ flex: 1, minWidth: 0, justifyContent: 'center', gap: 2 }}
      >
        <Text variant="chatBodyStrong" style={{ lineHeight: 22, color: colors.fg }}>
          {title}
        </Text>
        <Text
          variant="footnote"
          numberOfLines={2}
          ellipsizeMode="tail"
          style={{ lineHeight: 19, color: colors.fg2 }}
        >
          {sub}
        </Text>
      </View>
      <View
        accessibilityElementsHidden
        style={{ marginLeft: 12, flexShrink: 0, alignItems: 'flex-end', justifyContent: 'center' }}
      >
        {right}
      </View>
      {divider ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: 0,
            left: PARTS_METRICS.cardRowSepInset,
            right: 0,
            height: 1,
            backgroundColor: colors.sep,
          }}
        />
      ) : null}
    </Pressable>
  );
}

function PlusCircle() {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: PARTS_METRICS.addCircleSize,
        height: PARTS_METRICS.addCircleSize,
        borderRadius: PARTS_METRICS.addCircleSize / 2,
        backgroundColor: colors.fill,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name="plus" size={18} color={colors.fg} />
    </View>
  );
}

function GlobeTile() {
  const { colors } = useTheme();
  const spec = SITE_ICON_SIZES.list;
  return (
    <View
      style={{
        width: spec.size,
        height: spec.size,
        borderRadius: spec.radius,
        backgroundColor: colors.fill,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name="globe" size={18} color={colors.fg2} />
    </View>
  );
}

/**
 * QA 빌드 전용. 공용 AddressField는 처음 글을 받지 않아 가짜 링크가 입력된 모습을 만들 수 없어,
 * 같은 모양(FIELD_LOOK)의 칸에 글을 미리 채워 그린다. 일반 번들에서는 쓰이지 않는다.
 */
function QaPrefilledAddress({
  value,
  onTextChange,
}: {
  value: string;
  onTextChange: (t: string) => void;
}) {
  const { colors } = useTheme();
  const text = inputTextProps('chatBody');
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        height: FIELD_LOOK.height,
        borderRadius: FIELD_LOOK.radius,
        backgroundColor: colors.fill,
        paddingLeft: FIELD_LOOK.padLeft,
        paddingRight: FIELD_LOOK.padRight,
      }}
    >
      <TextInput
        accessibilityLabel="사이트 주소"
        defaultValue={value}
        onChangeText={onTextChange}
        placeholder={ADDRESS_FIELD.placeholder}
        placeholderTextColor={colors.fg3}
        keyboardType={ADDRESS_FIELD.keyboardType}
        autoCapitalize={ADDRESS_FIELD.autoCapitalize}
        autoCorrect={ADDRESS_FIELD.autoCorrect}
        spellCheck={ADDRESS_FIELD.spellCheck}
        multiline={false}
        {...text}
        style={{ ...text.style, flex: 1, height: '100%', color: colors.fg }}
      />
    </View>
  );
}

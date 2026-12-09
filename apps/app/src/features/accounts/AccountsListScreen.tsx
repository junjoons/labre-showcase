import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import {
  ACCOUNT_SITES,
  type AccountSiteKey,
} from '../../../../../packages/shared/src/account-sites';
import { Icon } from '../../components/icons';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SPACE, Text, useTheme } from '../../theme';
import { AccountRow } from './AccountRow';
import {
  ACCOUNTS_TITLE,
  LOCK_LINE,
  ROW_ADDRESS,
  ROW_ADDRESS_SUB,
  ROW_CONNECT_SITE,
  ROW_LOG,
  ROW_MORE_SITES,
  ROW_RECOVERY,
  SECTION_OTHERS,
  SECTION_SCHOOL,
  SECTION_SECURITY,
  SECTION_SITES,
  STOP_ALL,
  STOP_ALL_NOTE,
} from './accountsCopy';
import {
  othersSectionSub,
  shortSiteTasks,
  sitePickerRows,
  type AccountRow as AccountRowModel,
  type ListView,
} from './accountsListModel';
import { ConnectForm, type LoginValues } from './ConnectForm';
import { Band, BiometricIcon, FineNote, GroupCard, LockLine, SectionHeader, Toast } from './parts';
import {
  PARTS_METRICS,
  SITE_ICON_SIZES,
  type AccountRowRight,
  type BiometricKind,
} from './partsModel';
import { SiteIcon } from './SiteIcon';

export interface AccountsListFormProps {
  saving: boolean;
  error?: string | null;
  valid: boolean;
  onValidChange: (valid: boolean) => void;
  takeRef: { current: (() => LoginValues) | null };
  onSubmit: () => void;
  /** QA 장면 등에서 비밀번호 칸에 바로 초점을 줄 때만 쓴다. */
  autoFocusPassword?: boolean;
}

export interface AccountsListScreenProps {
  view: ListView;
  toast?: string;
  biometric: BiometricKind;
  onBack?: () => void;
  form: AccountsListFormProps;
  onOpenItem: (id: string) => void;
  onReenable: (id: string) => void;
  onOpenSites: () => void;
  onSelectSite?: (siteKey: AccountSiteKey) => void;
  onOpenAddress: () => void;
  onOpenRecovery: () => void;
  onOpenLog: () => void;
  onStopAll: () => void;
  onRestartAll: () => void;
  onSecurityNote: () => void;
  /** QA 빌드 전용: 연 뒤 맨 아래로 내린 정지 캡처(-qaScrollEnd 1). */
  qaScrollEnd?: boolean;
  /** 잠금 줄 아래 안내(이 기기에 키가 없어 복구 코드가 필요할 때 등). */
  notice?: ReactNode;
  /** 사용 기록 줄을 눌러 펼친 기록(보안 카드 바로 아래). 없으면 그리지 않는다 */
  logPanel?: ReactNode;
}

const SCHOOL_CONNECT_DESC = '연결하면 Labre가 과제·마감 확인, 강의자료 열기, 공지 읽기를 대신해요.';
const RECOVERY_MISSING_SUB = '복구 코드 없음 · 만들기';
const COMPACT_HEIGHT_LIMIT = 700;
const RESTART_BUTTON_HEIGHT = 34;
const STOP_ALL_ROW_HEIGHT = 52;
const ACTION_ROW_MIN_HEIGHT = 58;

// 공용 icons.tsx에 없는 열쇠·시계·방패 꺼짐 아이콘(24×24 격자 선). 공용 파일은 고치지 않고 여기 둔다.
function KeyIcon({ size, color }: { size: number; color: string }) {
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

function ClockIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden>
      <Circle cx={12} cy={12} r={10} stroke={color} strokeWidth={2} />
      <Path
        d="M12 6v6l4 2"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ShieldOffIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden>
      <Path
        d="m2 2 20 20"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M5 5a1 1 0 0 0-1 1v7c0 5 3.5 7.5 7.67 8.94a1 1 0 0 0 .67.01c2.35-.82 4.48-1.97 5.9-3.71"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M9.309 3.652A12.252 12.252 0 0 0 11.24 2.28a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1v7a9.784 9.784 0 0 1-.08 1.264"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** 36×36 fill 모서리 10 아이콘 칸(cit). */
function IconTile({ children }: { children: ReactNode }) {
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

/** 목록 구역 아래의 '+ 사이트 더 보기' / '+ 사이트 연결' 줄. */
function ActionLinkRow({
  label,
  chevron,
  onPress,
}: {
  label: string;
  chevron?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: ACTION_ROW_MIN_HEIGHT,
        paddingHorizontal: PARTS_METRICS.screenX,
        paddingVertical: SPACE.m,
        flexDirection: 'row',
        alignItems: 'center',
        opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
      })}
    >
      <View style={{ marginRight: PARTS_METRICS.rowIconGap }}>
        <IconTile>
          <Icon name="plus" size={PARTS_METRICS.addIconSize} color={colors.accentText} />
        </IconTile>
      </View>
      <Text variant="subhead" style={{ flex: 1, fontWeight: '600', color: colors.accentText }}>
        {label}
      </Text>
      <View
        accessibilityElementsHidden
        style={{
          width: PARTS_METRICS.chevronSlotWidth,
          alignItems: 'flex-end',
          justifyContent: 'center',
        }}
      >
        {chevron ? (
          <Icon name="chevron-right" size={PARTS_METRICS.chevronIconSize} color={colors.fg3} />
        ) : null}
      </View>
    </Pressable>
  );
}

function rowRightOf(
  row: AccountRowModel,
  biometric: BiometricKind,
  onReenable: (id: string) => void,
): AccountRowRight {
  if (row.action.kind === 'reenable') {
    return {
      kind: 'action',
      label: row.action.label,
      biometric,
      onPress: () => onReenable(row.id),
    };
  }
  return { kind: 'tag', tone: row.tag.tone, text: row.tag.label };
}

/**
 * 설정에서 들어오는 연결된 계정 목록 화면(순수 UI).
 * 빈 상태에서는 학교 폼이 이미 열려 있고, 연결 뒤에는 학교·사이트·보안 구역과 멈춤 띠·모두 멈추기를 그린다.
 */
export function AccountsListScreen({
  view,
  toast,
  biometric,
  onBack,
  form,
  onOpenItem,
  onReenable,
  onOpenSites,
  onSelectSite,
  onOpenAddress,
  onOpenRecovery,
  onOpenLog,
  onStopAll,
  onRestartAll,
  onSecurityNote,
  qaScrollEnd,
  notice,
  logPanel,
}: AccountsListScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const isCompact = windowHeight <= COMPACT_HEIGHT_LIMIT;

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const viewportHeightRef = useRef(0);
  const formBottomRef = useRef(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!qaScrollEnd) return;
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 900);
    return () => clearTimeout(t);
  }, [qaScrollEnd]);

  const scrollFormIntoView = useCallback((kbHeight: number, animated: boolean) => {
    if (kbHeight <= 0) return;
    const formBottom = formBottomRef.current;
    const viewportHeight = viewportHeightRef.current;
    if (formBottom > 0 && viewportHeight > 0) {
      const visibleHeight = viewportHeight - kbHeight;
      const targetY = Math.max(0, formBottom + SPACE.l - visibleHeight);
      if (targetY > 0) {
        scrollRef.current?.scrollTo({ y: targetY, animated });
      }
    } else {
      scrollRef.current?.scrollToEnd({ animated });
    }
  }, []);

  useEffect(() => {
    const onShow = (e: { endCoordinates: { height: number } }) => {
      const h = e.endCoordinates.height;
      setKeyboardHeight(h);
      requestAnimationFrame(() => scrollFormIntoView(h, true));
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
  }, [scrollFormIntoView]);

  const handleScrollLayout = (e: LayoutChangeEvent) => {
    viewportHeightRef.current = e.nativeEvent.layout.height;
  };

  const handleFormLayout = (e: LayoutChangeEvent) => {
    formBottomRef.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height;
    if (keyboardHeight > 0) {
      scrollFormIntoView(keyboardHeight, false);
    }
  };

  const connectedKeys: AccountSiteKey[] = [...view.schoolRows, ...view.siteRows]
    .map((r) => r.siteKey)
    .filter((k): k is AccountSiteKey => k !== 'custom');

  const otherCatalogRows = sitePickerRows(connectedKeys, '', 'all').slice(0, 3);
  const hanyang = ACCOUNT_SITES.hanyang;

  const renderOtherSitesSection = () => (
    <View>
      <SectionHeader
        title={SECTION_OTHERS}
        sub={othersSectionSub(view.schoolRows.length + view.siteRows.length > 0)}
      />
      {otherCatalogRows.map((site) => (
        <AccountRow
          key={site.siteKey}
          icon={<SiteIcon site={site.siteKey} size="list" />}
          title={site.name}
          sub={shortSiteTasks(site.siteKey)}
          right={{ kind: 'add' }}
          onPress={() => (onSelectSite ? onSelectSite(site.siteKey) : onOpenSites())}
          divider
        />
      ))}
      <AccountRow
        icon={
          <IconTile>
            <Icon name="globe" size={18} color={colors.fg2} />
          </IconTile>
        }
        title={ROW_ADDRESS}
        sub={ROW_ADDRESS_SUB}
        right={{ kind: 'add' }}
        onPress={onOpenAddress}
        divider
      />
      <ActionLinkRow label={ROW_MORE_SITES} chevron onPress={onOpenSites} />
    </View>
  );

  // SE(height <= 700)에서는 위 여백을 줄여 첫 화면에 학교 칸과 연결하기 단추가 모두 들어오게 한다.
  const headPaddingTop = onBack ? (isCompact ? SPACE.xs : 10) : isCompact ? SPACE.l : SPACE.xl;

  return (
    <Screen tone="bg" bottom={false}>
      {onBack ? <ScreenHeader onPress={onBack} /> : null}
      <ScrollView
        ref={scrollRef}
        onLayout={handleScrollLayout}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={{
          paddingTop: headPaddingTop,
          paddingBottom: Math.max(insets.bottom, 0) + SPACE.xxxl + keyboardHeight,
        }}
      >
        <View style={{ paddingHorizontal: PARTS_METRICS.screenX }}>
          <Text variant="title1" accessibilityRole="header" style={{ color: colors.fg }}>
            {ACCOUNTS_TITLE}
          </Text>
          <Text variant="meta" style={{ color: colors.fg2, marginTop: SPACE.xs }}>
            {view.summary.text}
            {view.summary.emphasis ? (
              <Text
                variant="meta"
                style={{
                  color: view.summary.emphasis.tone === 'check' ? colors.chkFg : colors.chgFg,
                  fontWeight: '600',
                }}
              >
                {view.summary.emphasis.text}
              </Text>
            ) : null}
          </Text>
        </View>

        <View style={{ marginTop: isCompact ? SPACE.m : SPACE.l }}>
          <LockLine text={LOCK_LINE} onPress={onSecurityNote} />
        </View>

        {notice ? <View style={{ marginTop: SPACE.m }}>{notice}</View> : null}

        {view.empty ? (
          <>
            <View style={isCompact ? { marginTop: -SPACE.s } : undefined}>
              <SectionHeader title={SECTION_SCHOOL} />
            </View>
            <View onLayout={handleFormLayout}>
              <GroupCard padded style={{ marginHorizontal: PARTS_METRICS.screenX }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.m }}>
                  <SiteIcon site="hanyang" size="m" />
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Text
                      variant="chatBodyStrong"
                      style={{ fontWeight: '700', lineHeight: 22, color: colors.fg }}
                    >
                      {hanyang.label}
                    </Text>
                    <Text variant="sectionLabel" style={{ color: colors.fg2 }}>
                      {`${hanyang.domain} · ${hanyang.loginName} 아이디`}
                    </Text>
                  </View>
                </View>

                <Text
                  variant="meta"
                  style={{ color: colors.fg2, lineHeight: 22, marginTop: SPACE.m }}
                >
                  {SCHOOL_CONNECT_DESC}
                </Text>

                <View style={{ marginTop: isCompact ? SPACE.m : 14 }}>
                  <ConnectForm
                    site="hanyang"
                    saving={form.saving}
                    error={form.error}
                    valid={form.valid}
                    biometric={biometric}
                    onValidChange={form.onValidChange}
                    takeRef={form.takeRef}
                    onSubmit={form.onSubmit}
                    autoFocusPassword={form.autoFocusPassword}
                  />
                </View>
              </GroupCard>
            </View>

            {renderOtherSitesSection()}
          </>
        ) : (
          <>
            {view.stoppedBand ? (
              <View style={{ marginTop: SPACE.m }}>
                <Band
                  tone="neutral"
                  icon="circle-pause"
                  title={view.stoppedBand.title}
                  body={view.stoppedBand.body}
                  action={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={view.stoppedBand.action}
                      onPress={onRestartAll}
                      style={({ pressed }) => ({
                        alignSelf: 'flex-start',
                        minHeight: RESTART_BUTTON_HEIGHT,
                        borderRadius: PARTS_METRICS.capsuleRadius,
                        backgroundColor: colors.fill,
                        paddingHorizontal: 14,
                        paddingVertical: 6,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
                      })}
                    >
                      <BiometricIcon kind={biometric} size={15} color={colors.fg} />
                      <Text variant="tag" style={{ color: colors.fg }}>
                        {view.stoppedBand.action}
                      </Text>
                    </Pressable>
                  }
                />
              </View>
            ) : null}

            {view.schoolRows.length > 0 ? (
              <View>
                <SectionHeader title={SECTION_SCHOOL} />
                {view.schoolRows.map((row, index) => (
                  <AccountRow
                    key={row.id}
                    icon={<SiteIcon site={row.siteKey} size="list" label={row.name} />}
                    title={row.name}
                    sub={row.sub}
                    subTone={row.subTone}
                    right={rowRightOf(row, biometric, onReenable)}
                    chevron
                    onPress={() => onOpenItem(row.id)}
                    divider={index < view.schoolRows.length - 1}
                  />
                ))}
              </View>
            ) : null}

            {view.siteRows.length > 0 ? (
              <View>
                <SectionHeader title={SECTION_SITES} />
                {view.siteRows.map((row) => (
                  <AccountRow
                    key={row.id}
                    icon={<SiteIcon site={row.siteKey} size="list" label={row.name} />}
                    title={row.name}
                    sub={row.sub}
                    subTone={row.subTone}
                    right={rowRightOf(row, biometric, onReenable)}
                    chevron
                    onPress={() => onOpenItem(row.id)}
                    divider
                  />
                ))}
                <ActionLinkRow label={ROW_CONNECT_SITE} chevron onPress={onOpenSites} />
              </View>
            ) : (
              renderOtherSitesSection()
            )}

            <View>
              <SectionHeader title={SECTION_SECURITY} />
              <GroupCard style={{ marginHorizontal: PARTS_METRICS.screenX }}>
                <AccountRow
                  icon={
                    <IconTile>
                      <KeyIcon size={18} color={colors.fg2} />
                    </IconTile>
                  }
                  title={ROW_RECOVERY}
                  sub={view.security.recovery.sub}
                  subTone={
                    view.security.recovery.sub === RECOVERY_MISSING_SUB ? 'check' : 'secondary'
                  }
                  chevron
                  onPress={onOpenRecovery}
                  divider
                />
                <AccountRow
                  icon={
                    <IconTile>
                      <ClockIcon size={18} color={colors.fg2} />
                    </IconTile>
                  }
                  title={ROW_LOG}
                  sub={view.security.log.sub}
                  subTone="secondary"
                  chevron
                  onPress={onOpenLog}
                  divider={false}
                />
              </GroupCard>
              {logPanel ?? null}
            </View>

            {view.showStopAll ? (
              <View style={{ marginTop: SPACE.l }}>
                <GroupCard style={{ marginHorizontal: PARTS_METRICS.screenX }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={STOP_ALL}
                    onPress={onStopAll}
                    style={({ pressed }) => ({
                      minHeight: STOP_ALL_ROW_HEIGHT,
                      paddingHorizontal: SPACE.l,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: SPACE.s,
                      opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
                    })}
                  >
                    <ShieldOffIcon size={20} color={colors.destructive} />
                    <Text
                      variant="chatBodyStrong"
                      style={{ color: colors.destructive, lineHeight: 22 }}
                    >
                      {STOP_ALL}
                    </Text>
                  </Pressable>
                </GroupCard>
                <FineNote text={STOP_ALL_NOTE} />
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      {toast ? <Toast text={toast} /> : null}
    </Screen>
  );
}

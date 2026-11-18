import type { ReactNode } from 'react';
import { Modal, Pressable, Switch as RNSwitch, useWindowDimensions, View } from 'react-native';
import { Text, useTheme } from '../../theme';
import { Glass } from '../glass';
import { Icon } from '../icons';
import { filledCells, levelWord, progressRatio } from './meter';

export function Segment({
  options,
  value,
  onChange,
  label,
}: {
  options: string[];
  value: number;
  onChange: (i: number) => void;
  label: string;
}) {
  const { colors, a11y } = useTheme();
  // 캡슐 트랙. 큰 글자에서는 높이가 글자를 따라 늘어난다(minHeight, 반지름은 항상 캡슐).
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={{
        minHeight: 44,
        borderRadius: 999,
        padding: 3,
        flexDirection: 'row',
        backgroundColor: colors.fill,
        borderWidth: a11y.increaseContrast ? 1 : 0,
        borderColor: colors.sep,
      }}
    >
      {options.map((o, i) => (
        <Pressable
          key={o}
          accessibilityRole="tab"
          accessibilityLabel={o}
          accessibilityState={{ selected: i === value }}
          onPress={() => onChange(i)}
          style={{
            flex: 1,
            minHeight: 38,
            paddingHorizontal: 6,
            paddingVertical: 4,
            borderRadius: 999,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: i === value ? colors.splitThumb : 'transparent',
            ...(i === value
              ? {
                  shadowColor: '#000',
                  shadowOpacity: 0.12,
                  shadowRadius: 3,
                  shadowOffset: { width: 0, height: 1 },
                }
              : null),
          }}
        >
          <Text variant="meta" style={{ fontWeight: '600', textAlign: 'center' }}>
            {o}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// 시스템 iOS 26 스위치. 접근성 라벨을 그대로 둬 XCUITest가 같은 이름으로 찾는다. 히트 영역은 67x44.
export function Switch({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ width: 67, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <RNSwitch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.accent }}
      />
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <Text
      variant="sectionLabel"
      style={{ color: colors.fg2, fontWeight: '600', marginBottom: 8, paddingHorizontal: 16 }}
    >
      {children}
    </Text>
  );
}

export function GroupRow({
  label,
  value,
  onPress,
  right,
  destructive,
  stackValue,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  right?: ReactNode;
  destructive?: boolean;
  /** 값이 길어 라벨을 가릴 수 있는 행은 항상 라벨 아래에 값을 쌓는다 */
  stackValue?: boolean;
}) {
  const { colors } = useTheme();
  // 큰 글자(접근성 크기)에서는 라벨 아래에 상태를 쌓고, 오른쪽 요소는 같은 줄 오른쪽에 둔다.
  const stacked = useWindowDimensions().fontScale >= 1.3 || !!stackValue;
  const labelStyle = destructive ? { color: colors.destructive } : null;
  const trailing =
    right ?? (onPress ? <Icon name="chevron-right" size={18} color={colors.fg3} /> : null);
  return (
    <Pressable
      // 누를 수 없는 행의 오른쪽 컨트롤(스위치·버튼)은 행에 묶이지 않아야 VoiceOver와 UI 시험이 따로 잡는다.
      accessible={!!onPress || !right}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={onPress}
      style={{
        minHeight: 52,
        paddingHorizontal: 16,
        paddingVertical: 8,
        gap: 8,
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: colors.sep,
      }}
    >
      {value && !stacked ? (
        <>
          <Text variant="body" numberOfLines={1} style={[{ flexShrink: 1 }, labelStyle]}>
            {label}
          </Text>
          <Text
            variant="footnote"
            numberOfLines={1}
            style={{ flexShrink: 0, marginLeft: 'auto', color: colors.fg2 }}
          >
            {value}
          </Text>
        </>
      ) : (
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="body" style={labelStyle}>
            {label}
          </Text>
          {value ? (
            <Text variant="subhead" style={{ color: colors.fg2 }}>
              {value}
            </Text>
          ) : null}
        </View>
      )}
      {trailing ? <View style={{ flexShrink: 0 }}>{trailing}</View> : null}
    </Pressable>
  );
}

// 스크림은 탭을 먹기만 하고 닫지 않는다. 닫기는 버튼으로만.
// 모양만 시안대로: 모서리 38, 화면 가장자리 8 띄움, 바탕은 Glass 한 겹(투명도 줄이기면 불투명). 시트 안 버튼은 일반 버튼.
export function BottomSheet({
  visible,
  title,
  children,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}: {
  visible: boolean;
  title: string;
  children: ReactNode;
  actionLabel: string;
  onAction: () => void;
  /** 주 버튼 아래 보조 버튼(취소 등, D-239). 없으면 그리지 않는다. */
  secondaryLabel?: string;
  onSecondary?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim }}>
        <View
          accessibilityViewIsModal
          accessibilityLabel={title}
          style={{ marginHorizontal: 8, marginBottom: 8 }}
        >
          <Glass style={{ borderRadius: 38, padding: 20 }}>
            <View
              style={{
                width: 36,
                height: 5,
                borderRadius: 3,
                alignSelf: 'center',
                backgroundColor: colors.sep,
                marginBottom: 12,
              }}
            />
            <Text variant="title2" style={{ marginBottom: 12 }}>
              {title}
            </Text>
            {children}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={actionLabel}
              onPress={onAction}
              style={{
                minHeight: 52,
                paddingVertical: 8,
                borderRadius: 26,
                marginTop: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.accent,
              }}
            >
              <Text variant="headline" style={{ color: colors.accentFg, fontWeight: '700' }}>
                {actionLabel}
              </Text>
            </Pressable>
            {secondaryLabel && onSecondary ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={secondaryLabel}
                onPress={onSecondary}
                style={{
                  minHeight: 52,
                  paddingVertical: 8,
                  borderRadius: 26,
                  marginTop: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors.fill,
                }}
              >
                <Text variant="headline" style={{ color: colors.fg, fontWeight: '600' }}>
                  {secondaryLabel}
                </Text>
              </Pressable>
            ) : null}
          </Glass>
        </View>
      </View>
    </Modal>
  );
}

export function ProgressBar({ step, total = 3 }: { step: number; total?: number }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`진행 ${step}/${total}`}
      accessibilityValue={{ min: 0, max: total, now: step }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
    >
      <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.fill }}>
        <View
          style={{
            width: `${progressRatio(step, total) * 100}%`,
            height: 4,
            borderRadius: 2,
            backgroundColor: colors.accent,
          }}
        />
      </View>
      <Text variant="footnote" tabular style={{ color: colors.fg2 }}>
        {step}/{total}
      </Text>
    </View>
  );
}

export function ConfidenceMeter({ score, precise }: { score: number; precise?: boolean }) {
  const { colors } = useTheme();
  const n = filledCells(score);
  const word = levelWord(score);
  return (
    <View
      accessible
      accessibilityLabel={`확신도 ${word}, ${Math.round(score * 100)}점`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <View
          key={i}
          style={{
            width: 18,
            height: 6,
            borderRadius: 3,
            backgroundColor: i < n ? (word === '낮음' ? colors.chkFg : colors.accent) : colors.fill,
          }}
        />
      ))}
      <Text variant="footnote" tabular style={{ color: colors.fg2, marginLeft: 6 }}>
        {precise ? `확신도 ${word} · ${score.toFixed(2)}` : `${Math.round(score * 100)} ${word}`}
      </Text>
    </View>
  );
}

export function InfoPanel({
  tone,
  children,
}: {
  tone: 'success' | 'warn' | 'example';
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const bg =
    tone === 'success' ? colors.accentSoft : tone === 'warn' ? colors.chkBg : 'transparent';
  return (
    <View
      accessible
      style={{
        borderRadius: 14,
        padding: 14,
        backgroundColor: bg,
        borderWidth: tone === 'example' ? 1 : 0,
        borderStyle: 'dashed',
        borderColor: colors.sep,
      }}
    >
      {children}
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', padding: 24, gap: 8 }}>
      <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
        {icon}
      </View>
      <Text variant="title2" style={{ fontWeight: '700' }}>
        {title}
      </Text>
      <Text variant="subhead" style={{ color: colors.fg2, textAlign: 'center' }}>
        {description}
      </Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={{
            minHeight: 44,
            paddingVertical: 8,
            paddingHorizontal: 20,
            borderRadius: 22,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.accent,
            marginTop: 8,
          }}
        >
          <Text variant="bodyStrong" style={{ color: colors.accentFg, fontWeight: '700' }}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

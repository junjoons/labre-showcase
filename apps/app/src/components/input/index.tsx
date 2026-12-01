import { useState, type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  Switch as RNSwitch,
  TextInput,
  useWindowDimensions,
  View,
  type TextInputProps,
} from 'react-native';
import { inputTextProps, RADIUS, Text, useTheme } from '../../theme';
import { Button } from '../display';
import {
  emptyStateStyle,
  groupRowStyle,
  rowChevron,
  rowStacks,
  sheetButtons,
  sheetStyle,
  type EmptyTone,
  type RowTone,
  type SheetAction,
} from '../display/partStyles';
import { Icon, type IconName } from '../icons';
import { filledCells, levelWord, progressRatio } from './meter';
import {
  TEXT_FIELD_LABEL_VARIANT,
  TEXT_FIELD_VARIANT,
  textFieldBehavior,
  textFieldStyle,
} from './textField';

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
        borderRadius: RADIUS.capsule,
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
            borderRadius: RADIUS.capsule,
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

// 이름표는 display 한 벌만 둔다(D-257). 입력 화면은 여기서 가져와도 같은 부품이다.
export { SectionLabel } from '../display';

/**
 * 공용 입력칸: 높이 50, 모서리 12, 회색 채움, 초점 때 강조색 테두리 2, 글자 17.
 * label은 읽기 이름이자 기본 자리표시 글. title을 주면 칸 위에 이름(15/600)을 보인다. secure는 가리고 자동 고침류를 끈다.
 */
export function TextField({
  label,
  title,
  placeholder,
  secure,
  autoCorrect,
  style,
  onFocus,
  onBlur,
  ...rest
}: Omit<TextInputProps, 'secureTextEntry' | 'accessibilityLabel'> & {
  label: string;
  title?: string;
  secure?: boolean;
}) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const input = inputTextProps(TEXT_FIELD_VARIANT);
  const field = (
    <TextInput
      placeholderTextColor={colors.fg3}
      {...input}
      {...rest}
      {...textFieldBehavior({ label, placeholder, secure, autoCorrect })}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[input.style, textFieldStyle(colors, focused), style]}
    />
  );
  if (!title) return field;
  return (
    <View style={{ gap: 8 }}>
      <Text
        variant={TEXT_FIELD_LABEL_VARIANT}
        style={{ color: colors.fg2, paddingLeft: 4 }}
        importantForAccessibility="no"
        accessibilityElementsHidden
      >
        {title}
      </Text>
      {field}
    </View>
  );
}

/**
 * 묶음 속 줄: 최소 높이 56, 좌우 18, 이름 17, 값·설명 15, 회색 화살표, (있으면) 선 아이콘 22 + 간격 14.
 * 줄 사이 선은 글자 시작점부터. 화살표는 다른 화면으로 들어가는 줄에만(누를 수 없는 줄·추가·위험 같은 동작 줄에는 없다).
 * tone: add(강조색 글자) | danger(빨간 글자).
 * 값이 한 줄에 다 들어가지 않으면(또는 큰 글자면) 이름 아래로 쌓아 글자가 잘리지 않게 한다.
 */
export function GroupRow({
  label,
  value,
  onPress,
  right,
  tone,
  icon,
  stackValue,
  action,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  right?: ReactNode;
  tone?: RowTone;
  icon?: IconName;
  /** 들어가는 화면 없이 누르면 바로 일이 일어나는 동작 줄(로그아웃 등): 화살표가 없다. */
  action?: boolean;
  /** 값이 길어 라벨을 가릴 수 있는 행은 항상 라벨 아래에 값을 쌓는다 */
  stackValue?: boolean;
}) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const s = groupRowStyle({ tone }, colors);
  const stacked = rowStacks({
    label,
    value,
    fontScale,
    stackValue,
    hasIcon: !!icon,
    trailing: right
      ? 'control'
      : rowChevron({ onPress: !!onPress, tone, action })
        ? 'chevron'
        : 'none',
  });
  const trailing =
    right ??
    (rowChevron({ onPress: !!onPress, tone, action }) ? (
      <Icon name="chevron-right" size={16} color={s.chevron} />
    ) : null);
  return (
    <Pressable
      // 누를 수 없는 행의 오른쪽 컨트롤(스위치·버튼)은 행에 묶이지 않아야 VoiceOver와 UI 시험이 따로 잡는다.
      accessible={!!onPress || !right}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={onPress}
      style={({ pressed }) => [s.box, pressed && onPress ? { backgroundColor: colors.fill } : null]}
    >
      {icon ? (
        <View style={s.iconBox}>
          <Icon name={icon} size={s.iconSize} color={s.iconColor} />
        </View>
      ) : null}
      <View style={s.main}>
        {value && !stacked ? (
          <>
            <Text variant={s.labelVariant} style={[{ flexShrink: 1 }, s.label]}>
              {label}
            </Text>
            <Text
              variant={s.valueVariant}
              numberOfLines={1}
              style={[{ flexShrink: 0, marginLeft: 'auto' }, s.value]}
            >
              {value}
            </Text>
          </>
        ) : (
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant={s.labelVariant} style={s.label}>
              {label}
            </Text>
            {value ? (
              <Text variant={s.valueVariant} style={s.value}>
                {value}
              </Text>
            ) : null}
          </View>
        )}
        {trailing ? <View style={{ flexShrink: 0 }}>{trailing}</View> : null}
      </View>
    </Pressable>
  );
}

type SheetCancel =
  | { cancelLabel: string; onCancel: () => void }
  | {
      /** @deprecated 옛 API: 이 버튼은 회색 취소로 그린다. 금고 RevokeSheet만 쓰고 금고 카드(D-260)에서 옮긴다. */
      actionLabel: string;
      onAction: () => void;
    };

/**
 * 불투명 시트(좌우·아래 8, 모서리 38, 안쪽 24, 손잡이 36×5, 제목 21/700).
 * 행동 위계: action 하나(주 또는 위험) + 맨 아래 회색 cancel. 스크림은 탭을 먹기만 하고 닫지 않는다(닫기는 버튼으로만):
 * 되돌릴 수 없는 시트도 바깥을 눌러 닫히지 않는다.
 */
export function BottomSheet(
  props: {
    visible: boolean;
    title: string;
    children: ReactNode;
    action?: SheetAction;
  } & SheetCancel,
) {
  const { visible, title, children, action } = props;
  const { colors } = useTheme();
  const s = sheetStyle(colors);
  const cancel =
    'cancelLabel' in props
      ? { label: props.cancelLabel, onPress: props.onCancel }
      : { label: props.actionLabel, onPress: props.onAction };
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim }}>
        <View accessibilityViewIsModal accessibilityLabel={title} style={s.outer}>
          <View style={s.box}>
            <View style={s.grab} />
            <Text variant={s.titleVariant} style={s.title}>
              {title}
            </Text>
            {children}
            <View style={s.actions}>
              {sheetButtons(action, cancel).map((b) => (
                <Button
                  key={b.key}
                  variant={b.variant}
                  title={b.label}
                  disabled={b.disabled}
                  onPress={b.onPress}
                />
              ))}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** label을 주면 그 이름으로 읽히고 옆의 n/total 숫자는 숨긴다(퍼센트 막대 등, D-252). */
export function ProgressBar({
  step,
  total = 3,
  label,
}: {
  step: number;
  total?: number;
  label?: string;
}) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? `진행 ${step}/${total}`}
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
      {label === undefined ? (
        <Text variant="footnote" tabular style={{ color: colors.fg2 }}>
          {step}/{total}
        </Text>
      ) : null}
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

/**
 * 상태 머리·빈 상태: 왼쪽 정렬, 타일 52(모서리 16, 옅은 강조색), 제목 21/700, 설명 16 회색, 버튼도 왼쪽.
 * tone muted는 불러오기 실패처럼 막힌 상태(회색 타일). 가운데 아이콘 + 알약 구도는 쓰지 않는다.
 */
export function EmptyState({
  icon,
  tone = 'accent',
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  tone?: EmptyTone;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors } = useTheme();
  const s = emptyStateStyle(tone, colors);
  return (
    <View style={s.box}>
      <View style={s.tile}>
        <Icon name={icon} size={26} color={s.iconColor} />
      </View>
      <Text variant={s.titleVariant} accessibilityRole="header">
        {title}
      </Text>
      <Text variant={s.descVariant} style={s.desc}>
        {description}
      </Text>
      {actionLabel && onAction ? (
        <View style={{ marginTop: 12, alignSelf: 'stretch' }}>
          <Button layout="inline" title={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

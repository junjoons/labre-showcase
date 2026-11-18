// 녹음 화면들(녹음 탭·수업 정리·일정 확인 카드·대화 수업 정리 카드)이 함께 쓰는 부품(D-239).
// 원칙: 유리는 내용 위에 떠 있는 층(위 띠·아래 조작·상태 칩·시트)에만, 읽는 면(요약·인용·카드)은 불투명.
// 모서리·여백·글자 위계는 대화 작업 카드(TaskCard: 22·16·footnote 이름표 + bodyStrong 제목)와 같다.
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { TOUCH_MIN } from '../../components/display';
import { Glass } from '../../components/glass';
import { Icon } from '../../components/icons';
import { Text, useTheme } from '../../theme';
import type { Notice } from './recordingView';

/** 카드 모서리(대화 작업 카드와 같은 22)와 안쪽 여백 16. */
export const CARD_RADIUS = 22;
export const CARD_PAD = 16;

/** 읽는 면: 불투명. bubble은 대화 안(받은 말풍선 색), surface는 묶음 바탕 위. */
export function Panel({
  children,
  tone = 'surface',
  style,
}: {
  children: ReactNode;
  tone?: 'surface' | 'bubble';
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: tone === 'bubble' ? colors.bubbleIn : colors.surface,
          borderRadius: CARD_RADIUS,
          padding: CARD_PAD,
          gap: 10,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** 제목이 있는 본문 구역. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <Text
        variant="sectionLabel"
        accessibilityRole="header"
        style={{ color: colors.fg2, paddingHorizontal: 4 }}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

/** 받아쓴 원문 인용: 본문과 구분되는 왼쪽 줄 + 작은 이름표. */
export function QuoteBlock({ label, quote }: { label: string; quote: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${quote}`}
      style={{ borderLeftWidth: 3, borderLeftColor: colors.sep, paddingLeft: 12, gap: 2 }}
    >
      <Text variant="footnote" style={{ color: colors.fg2 }}>
        {label}
      </Text>
      <Text variant="subhead" style={{ color: colors.fg }}>
        {`“${quote}”`}
      </Text>
    </View>
  );
}

/** 알림 줄: 아이콘 + 글 + (있으면) 행동 버튼. 녹음 화면의 오류·경고는 모두 이 모양(D-238). */
export function NoticeRow({ notice, onAction }: { notice: Notice; onAction?: () => void }) {
  const { colors } = useTheme();
  const tint =
    notice.tone === 'error'
      ? colors.destructive
      : notice.tone === 'warn'
        ? colors.chkFg
        : colors.fg2;
  const bg =
    notice.tone === 'error'
      ? colors.destructiveSoft
      : notice.tone === 'warn'
        ? colors.chkBg
        : colors.bubbleIn;
  return (
    <View
      accessibilityRole={notice.tone === 'error' ? 'alert' : undefined}
      style={{ flexDirection: 'row', gap: 10, borderRadius: 18, padding: 14, backgroundColor: bg }}
    >
      <View style={{ paddingTop: 2 }}>
        <Icon name="alert" size={20} color={tint} />
      </View>
      <View style={{ flex: 1, gap: 10 }}>
        <Text variant="subhead" style={{ color: colors.fg }}>
          {notice.text}
        </Text>
        {notice.action && onAction ? (
          <SmallAction label={notice.action.label} onPress={onAction} />
        ) : null}
      </View>
    </View>
  );
}

export function SmallAction({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        alignSelf: 'flex-start',
        minHeight: TOUCH_MIN,
        borderRadius: 22,
        paddingHorizontal: 16,
        justifyContent: 'center',
        backgroundColor: colors.fill,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Text variant="headline" style={{ fontWeight: '600' }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** 카드 안 버튼: 같은 너비로 나란히(누를 수 있는 것이 분명하게 채운 캡슐). */
export function CardButton({
  title,
  onPress,
  primary,
  disabled,
}: {
  title: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: TOUCH_MIN,
        borderRadius: TOUCH_MIN / 2,
        paddingHorizontal: 12,
        paddingVertical: 6,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: primary ? colors.accent : colors.fill,
        opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
      })}
    >
      <Text
        variant="headline"
        numberOfLines={2}
        style={{ color: primary ? colors.accentFg : colors.fg, textAlign: 'center' }}
      >
        {title}
      </Text>
    </Pressable>
  );
}

/** 떠 있는 조작 캡슐(52). primary는 초록 채움(유리 위에 유리 없음: 묶음 안에서 단색), 아니면 유리. */
export function FloatingButton({
  title,
  onPress,
  primary,
}: {
  title: string;
  onPress: () => void;
  primary?: boolean;
}) {
  const { colors } = useTheme();
  const label = (
    <Text
      variant="headline"
      numberOfLines={2}
      style={{ color: primary ? colors.accentFg : colors.fg, textAlign: 'center' }}
    >
      {title}
    </Text>
  );
  const box: ViewStyle = {
    minHeight: 52,
    borderRadius: 26,
    paddingHorizontal: 16,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => ({ flex: 1, opacity: primary && pressed ? 0.8 : 1 })}
    >
      {/* flexGrow: 나란한 두 캡슐 중 한쪽이 두 줄이 되어도 높이가 같다 */}
      {primary ? (
        <View style={[box, { flexGrow: 1, backgroundColor: colors.accent }]}>{label}</View>
      ) : (
        <Glass interactive style={[box, { flexGrow: 1 }]}>
          {label}
        </Glass>
      )}
    </Pressable>
  );
}

export type ChipTone = 'progress' | 'done' | 'warn' | 'error' | 'rec' | 'idle';

/** 유리 상태 칩: 점(또는 아이콘) + 짧은 글. 내용 위 띠·녹음 탭 주인공 위에 뜬다. */
export function StatusChip({
  label,
  tone,
  dot,
}: {
  label: string;
  tone: ChipTone;
  /** 점 자리를 바꿔 끼운다(녹음 중 숨 쉬는 점). */
  dot?: ReactNode;
}) {
  const { colors } = useTheme();
  const tint =
    tone === 'done'
      ? colors.accentText
      : tone === 'error'
        ? colors.destructive
        : tone === 'warn'
          ? colors.chkFg
          : tone === 'rec'
            ? colors.recFg
            : colors.fg2;
  const mark =
    dot ??
    (tone === 'done' ? (
      <Icon name="check" size={16} color={tint} strokeWidth={2.4} />
    ) : tone === 'error' || tone === 'warn' ? (
      <Icon name="alert" size={16} color={tint} />
    ) : (
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: tint }} />
    ));
  // 유리는 뒤에 깔린 형제 층이고 글·점은 그 위 형제다: 숨 쉬는 점이 유리 뷰의 자식으로 들어가지 않게 한다(D-88 규칙의 보수적 적용).
  // 모양은 GlassChip과 같다.
  return (
    <View
      style={{
        minHeight: 36,
        borderRadius: 18,
        paddingHorizontal: 12,
        justifyContent: 'center',
        alignSelf: 'center',
      }}
    >
      <Glass style={[StyleSheet.absoluteFill, { borderRadius: 18 }]} />
      <View
        accessible
        accessibilityLabel={label}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
      >
        {mark}
        <Text variant="footnote" numberOfLines={1} style={{ color: tint, fontWeight: '600' }}>
          {label}
        </Text>
      </View>
    </View>
  );
}

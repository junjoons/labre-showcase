// 녹음 화면들(녹음 탭·수업 정리·일정 확인 카드·대화 수업 정리 카드)이 함께 쓰는 부품(D-239).
// D-257: 읽는 면(옛 Panel)은 공용 Card kind panel·bubble, 버튼(옛 CardButton·SmallAction)은 공용 Button layout card·inline,
// 알림 줄(옛 NoticeRow)은 공용 Notice로 옮겼다. 여기에는 녹음에만 쓰는 구역 제목·인용·유리 상태 칩이 남는다.
// 원칙: 유리는 내용 위에 떠 있는 층(위 띠·아래 조작·상태 칩·시트)에만, 읽는 면(요약·인용·카드)은 불투명.
// 모서리·여백·글자 위계는 대화 작업 카드(TaskCard: 22·16·footnote 이름표 + bodyStrong 제목)와 같다.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Glass } from '../../components/glass';
import { Icon } from '../../components/icons';
import { Text, useTheme } from '../../theme';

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

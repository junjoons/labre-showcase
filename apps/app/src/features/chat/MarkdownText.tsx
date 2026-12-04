import { Fragment, type ReactNode } from 'react';
import { Text as RNText, useWindowDimensions, View } from 'react-native';
import { Text, useTheme, type TextVariant } from '../../theme';
import { textStyle } from '../../theme/textStyle';
import {
  BULLET_GAP,
  blockGapBefore,
  bulletColumnWidth,
  listItemBodyStyle,
  markdownSpacing,
  type MarkdownSpacing,
} from './bubbleSize';
import {
  CHAT_BODY_VARIANT,
  CHAT_STRONG_VARIANT,
  headingVariant,
  paragraphLines,
  type Block,
  type Inline,
} from './markdown';
import { openLink } from './openLink';
import { SectionChip } from './SectionChip';

const MONO = 'Menlo';

// 안쪽 글자는 RN Text라 바깥 문단의 색·크기를 이어받는다.
function Inlines({ nodes }: { nodes: Inline[] }) {
  const { colors } = useTheme();
  return (
    <>
      {nodes.map((n, i): ReactNode => {
        switch (n.type) {
          case 'text':
            return <Fragment key={i}>{n.text}</Fragment>;
          case 'strong':
            return (
              <RNText key={i} style={textStyle(CHAT_STRONG_VARIANT)}>
                <Inlines nodes={n.children} />
              </RNText>
            );
          case 'em':
            return (
              <RNText key={i} style={{ fontStyle: 'italic' }}>
                <Inlines nodes={n.children} />
              </RNText>
            );
          case 'code':
            return (
              <RNText key={i} style={{ fontFamily: MONO, backgroundColor: colors.fill }}>
                {n.text}
              </RNText>
            );
          case 'link':
            return (
              <RNText
                key={i}
                accessibilityRole="link"
                onPress={() => openLink(n.href)}
                style={{ color: colors.accentText, textDecorationLine: 'underline' }}
              >
                <Inlines nodes={n.children} />
              </RNText>
            );
        }
      })}
    </>
  );
}

function Blocks({
  blocks,
  color,
  variant,
  space,
  inItem,
}: {
  blocks: Block[];
  color: string;
  variant: TextVariant;
  space: MarkdownSpacing;
  /** 목록 항목 안: 항목 안 줄은 본문 행간 그대로(줄 사이를 더 띄우지 않는다) */
  inItem?: boolean;
}) {
  const { colors, fontScale } = useBlockTheme();
  return (
    <View>
      {blocks.map((b, i) => {
        const marginTop = blockGapBefore(blocks[i - 1], b, space);
        switch (b.type) {
          case 'paragraph':
            if (inItem)
              return (
                <Text key={i} variant={variant} style={{ color, marginTop }}>
                  <Inlines nodes={b.children} />
                </Text>
              );
            return (
              <View key={i} style={{ marginTop, gap: space.line }}>
                {paragraphLines(b.children).map((line, k) => (
                  <Text key={k} variant={variant} style={{ color }}>
                    <Inlines nodes={line} />
                  </Text>
                ))}
              </View>
            );
          case 'heading':
            return (
              <Text
                key={i}
                variant={headingVariant(b.level)}
                accessibilityRole="header"
                style={{ color, marginTop }}
              >
                <Inlines nodes={b.children} />
              </Text>
            );
          case 'chip':
            return (
              <View key={i} style={{ marginTop }}>
                <SectionChip chipKey={b.key} label={b.label} count={b.count} />
              </View>
            );
          case 'code':
            return (
              <View
                key={i}
                style={{ marginTop, borderRadius: 10, padding: 10, backgroundColor: colors.fill }}
              >
                <Text variant="footnote" selectable style={{ fontFamily: MONO, color }}>
                  {b.text}
                </Text>
              </View>
            );
          case 'list':
            return (
              <View key={i} style={{ marginTop, gap: space.item }}>
                {b.items.map((item, k) => (
                  <View key={k} style={{ flexDirection: 'row', gap: BULLET_GAP }}>
                    {/* 글머리 칸은 고정 폭이라 긴 항목의 둘째 줄이 글머리 뒤 글 시작에 맞는다. VoiceOver는 글머리를 읽지 않는다. */}
                    <Text
                      variant={variant}
                      tabular={b.ordered}
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                      style={{
                        color: colors.fg3,
                        width: bulletColumnWidth(b.ordered, fontScale),
                        textAlign: b.ordered ? 'right' : 'left',
                      }}
                    >
                      {b.ordered ? `${b.start + k}.` : '•'}
                    </Text>
                    <View style={listItemBodyStyle}>
                      <Blocks blocks={item} color={color} variant={variant} space={space} inItem />
                    </View>
                  </View>
                ))}
              </View>
            );
        }
      })}
    </View>
  );
}

function useBlockTheme() {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  return { colors, fontScale };
}

/** 어시스턴트 말풍선 본문. Markdown을 RN 요소로 그린다(원시 HTML은 글자 그대로). */
export function MarkdownText({
  blocks,
  color,
  variant = CHAT_BODY_VARIANT,
}: {
  /** parseMarkdown 결과(말풍선이 폭을 정하려고 먼저 읽는다) */
  blocks: Block[];
  color: string;
  /** 대화 본문(chatBody, 17/24). 상태 안내 말풍선은 statusLine(17/24) */
  variant?: TextVariant;
}) {
  const { fontScale } = useWindowDimensions();
  return (
    <Blocks blocks={blocks} color={color} variant={variant} space={markdownSpacing(fontScale)} />
  );
}

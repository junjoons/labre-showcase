import { Fragment, type ReactNode } from 'react';
import { Linking, Text as RNText, View } from 'react-native';
import { Text, useTheme, type TextVariant } from '../../theme';
import { listItemBodyStyle } from './bubbleSize';
import { headingVariant, parseMarkdown, safeHref, type Block, type Inline } from './markdown';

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
              <RNText key={i} style={{ fontWeight: '700' }}>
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
                onPress={() => {
                  // 만들 때 한 번 걸렀지만 열기 직전에 다시 확인한다.
                  const href = safeHref(n.href);
                  if (href) void Linking.openURL(href);
                }}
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
}: {
  blocks: Block[];
  color: string;
  variant: TextVariant;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'paragraph':
            return (
              <Text key={i} variant={variant} style={{ color }}>
                <Inlines nodes={b.children} />
              </Text>
            );
          case 'heading':
            return (
              <Text
                key={i}
                variant={headingVariant(b.level)}
                accessibilityRole="header"
                style={{ color, fontWeight: '700' }}
              >
                <Inlines nodes={b.children} />
              </Text>
            );
          case 'code':
            return (
              <View key={i} style={{ borderRadius: 10, padding: 10, backgroundColor: colors.fill }}>
                <Text variant="footnote" selectable style={{ fontFamily: MONO, color }}>
                  {b.text}
                </Text>
              </View>
            );
          case 'list':
            return (
              <View key={i} style={{ gap: 4 }}>
                {b.items.map((item, k) => (
                  <View key={k} style={{ flexDirection: 'row', gap: 6 }}>
                    <Text
                      variant={variant}
                      tabular
                      style={{ color, minWidth: b.ordered ? 24 : 12 }}
                    >
                      {b.ordered ? `${b.start + k}.` : '•'}
                    </Text>
                    <View style={listItemBodyStyle}>
                      <Blocks blocks={item} color={color} variant={variant} />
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

/** 어시스턴트 말풍선 본문. Markdown을 RN 요소로 그린다(원시 HTML은 글자 그대로). */
export function MarkdownText({
  text,
  color,
  variant = 'body',
}: {
  text: string;
  color: string;
  /** 본문(19). 상태 안내 말풍선은 statusLine(17/24) */
  variant?: TextVariant;
}) {
  return <Blocks blocks={parseMarkdown(text)} color={color} variant={variant} />;
}

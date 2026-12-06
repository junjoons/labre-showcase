import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Card } from '../../../components/display';
import { Icon } from '../../../components/icons';
import { Text, useTheme } from '../../../theme';
import {
  OFFER_ACCEPT_TEXT,
  OFFER_DECLINE_TEXT,
  OFFER_HINT_TEXT,
  offerHeaderLabel,
  type OfferOp,
  type OfferState,
} from './offerCardModel';

function OfferButton({
  title,
  primary,
  onPress,
}: {
  title: string;
  primary?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 46,
        borderRadius: 23,
        paddingHorizontal: 14,
        paddingVertical: 6,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: primary ? colors.accent : colors.fill,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text
        variant="chatBodyStrong"
        numberOfLines={2}
        style={{ color: primary ? colors.accentFg : colors.fg, textAlign: 'center' }}
      >
        {title}
      </Text>
    </Pressable>
  );
}

/**
 * 알림 제안 카드(D-492): 윗줄 알림 아이콘·종류 이름(13/500 회색) + 서버 템플릿 body(17 평문).
 * open이면 [좋아요][아니요] 버튼과 안내 한 줄을 보이고, 누르면 버튼을 바로 숨겨 한 번만 보낸다.
 * 보내기에 실패하면 버튼이 다시 살아난다.
 */
export function OfferCard({
  text,
  op,
  state,
  onSend,
}: {
  text: string;
  op: OfferOp;
  state: OfferState;
  onSend: (reply: string) => Promise<boolean>;
}) {
  const { colors } = useTheme();
  const [sending, setSending] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const showActions = state === 'open' && !sending;

  const pick = (reply: typeof OFFER_ACCEPT_TEXT | typeof OFFER_DECLINE_TEXT) => {
    if (!showActions) return;
    setSending(true);
    Promise.resolve(onSend(reply)).then(
      (ok) => {
        if (!ok && alive.current) setSending(false);
      },
      () => {
        if (alive.current) setSending(false);
      },
    );
  };

  return (
    <Card kind="chat">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Icon name="bell" size={14} color={colors.fg2} strokeWidth={2} />
        <Text
          variant="caption"
          style={{ fontSize: 13, fontWeight: '500', lineHeight: 18, color: colors.fg2 }}
        >
          {offerHeaderLabel(op)}
        </Text>
      </View>
      <Text variant="chatBody" plain style={{ color: colors.fg, marginTop: 8 }}>
        {text}
      </Text>
      {showActions ? (
        <>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <OfferButton
              title={OFFER_ACCEPT_TEXT}
              primary
              onPress={() => pick(OFFER_ACCEPT_TEXT)}
            />
            <OfferButton title={OFFER_DECLINE_TEXT} onPress={() => pick(OFFER_DECLINE_TEXT)} />
          </View>
          <Text variant="footnote" style={{ color: colors.fg2, marginTop: 10 }}>
            {OFFER_HINT_TEXT}
          </Text>
        </>
      ) : null}
    </Card>
  );
}

import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Card, tagStyle } from '../../../components/display';
import { Icon } from '../../../components/icons';
import { Text, useTheme } from '../../../theme';
import { PARTS_METRICS } from '../../accounts/partsModel';
import {
  formatRemaining,
  handoffCopy,
  HANDOFF_FINISH,
  HANDOFF_FINISH_HINT,
  HANDOFF_OPEN_LIVE,
} from './taskCardModel';

/**
 * 넘겨받기 카드 v2(확정 시안). 처음(requested)엔 연한 회색 행 하나('라이브 뷰 열기 ›') + 선 아래 글자 버튼 '다 했어요',
 * 직접 하는 중(controlling)엔 작은 캡슐 둘. 끝났거나 시간이 지나면(stalled·'다 했어요'를 눌러 서버가 받거나 거절)
 * 카드를 아예 그리지 않는다: 상태 줄·접힌 줄·오류 글 없음. remainingSec은 아는 경우에만(목 대화) 남은 시간 줄을 그린다.
 */
export function HandoffCard({
  reason,
  phase,
  remainingSec,
  canFinish = false,
  onFinish,
  onOpenLive,
}: {
  reason: string;
  phase: 'requested' | 'controlling';
  remainingSec?: number;
  /** 작업이 기다리는 중이라 '다 했어요'를 눌러 이어 가게 할 수 있다(D-279) */
  canFinish?: boolean;
  onFinish?: () => Promise<boolean>;
  onOpenLive: () => void;
}) {
  const { colors } = useTheme();
  // '다 했어요'에 서버가 답하면(받음·거절 모두) 서버가 승인을 갱신하기 전이라도 이 카드는 더 그리지 않는다
  const [gone, setGone] = useState(false);
  const [busy, setBusy] = useState(false);
  const copy = handoffCopy(reason, gone ? 'finished' : phase, canFinish && Boolean(onFinish));
  if (!copy) return null;
  const finish = async () => {
    if (busy || !onFinish) return;
    setBusy(true);
    try {
      await onFinish();
    } finally {
      setGone(true);
      setBusy(false);
    }
  };
  const chip = tagStyle('changed', colors);
  return (
    <Card kind="chat">
      <View accessibilityRole="group" accessibilityLabel="넘겨받기 카드">
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: chip.backgroundColor,
            }}
          >
            <Icon name="pointer" size={19} color={chip.color} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              variant="caption"
              style={{ fontSize: 13, fontWeight: '500', lineHeight: 18, color: colors.fg2 }}
            >
              {copy.tag}
            </Text>
            <Text
              variant="bodyStrong"
              style={{
                fontSize: 17,
                fontWeight: '700',
                lineHeight: 24,
                color: colors.fg,
                marginTop: 2,
              }}
            >
              {copy.title}
            </Text>
          </View>
        </View>
        {remainingSec !== undefined && remainingSec > 0 ? (
          <Text variant="subhead" style={{ color: colors.fg, marginTop: 8 }}>
            {`남은 시간 ${formatRemaining(remainingSec)}`}
          </Text>
        ) : null}
        <Text
          variant="subhead"
          style={{
            fontSize: 15,
            lineHeight: 20,
            color: colors.fg2,
            marginTop: remainingSec !== undefined && remainingSec > 0 ? 4 : 8,
          }}
        >
          {copy.body}
        </Text>
        {copy.layout === 'row' ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={HANDOFF_OPEN_LIVE}
              onPress={onOpenLive}
              style={({ pressed }) => ({
                marginTop: 12,
                minHeight: 46,
                borderRadius: 14,
                backgroundColor: colors.fill,
                paddingLeft: 14,
                paddingRight: 12,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                opacity: pressed ? PARTS_METRICS.pressOpacity : 1,
              })}
            >
              <Icon name="globe" size={18} color={colors.accentText} strokeWidth={2} />
              <Text
                variant="chatBodyStrong"
                style={{
                  flex: 1,
                  fontSize: 16,
                  fontWeight: '600',
                  color: colors.accentText,
                }}
              >
                {HANDOFF_OPEN_LIVE}
              </Text>
              <Icon name="chevron-right" size={16} color={colors.fg3} strokeWidth={2} />
            </Pressable>
            {copy.finish ? (
              <View
                style={{
                  marginTop: 12,
                  borderTopWidth: 1,
                  borderTopColor: colors.sep,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Text
                  variant="subhead"
                  style={{ flex: 1, fontSize: 14, lineHeight: 20, color: colors.fg2 }}
                >
                  {HANDOFF_FINISH_HINT}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={HANDOFF_FINISH}
                  accessibilityState={{ disabled: busy, busy }}
                  disabled={busy}
                  onPress={() => void finish()}
                  style={({ pressed }) => ({
                    minHeight: 44,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    justifyContent: 'center',
                    opacity: busy ? 0.4 : pressed ? PARTS_METRICS.pressOpacity : 1,
                  })}
                >
                  {busy ? <ActivityIndicator size="small" color={colors.accentText} /> : null}
                  <Text
                    variant="chatBodyStrong"
                    style={{ fontSize: 15, fontWeight: '600', color: colors.accentText }}
                  >
                    {HANDOFF_FINISH}
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </>
        ) : (
          <View
            style={{
              marginTop: 12,
              flexDirection: 'row',
              justifyContent: 'flex-end',
              gap: 8,
            }}
          >
            <Capsule
              title={HANDOFF_OPEN_LIVE}
              bg={colors.fill}
              fg={colors.fg}
              disabled={busy}
              onPress={onOpenLive}
            />
            {copy.finish ? (
              <Capsule
                title={HANDOFF_FINISH}
                bg={colors.accentSoft}
                fg={colors.accentText}
                disabled={busy}
                busy={busy}
                onPress={() => void finish()}
              />
            ) : null}
          </View>
        )}
      </View>
    </Card>
  );
}

/** 작은 캡슐(OfferCard 응/아니 캡슐 값): 높이 36·둥근 18·가로 16·15/600 */
function Capsule({
  title,
  bg,
  fg,
  disabled,
  busy,
  onPress,
}: {
  title: string;
  bg: string;
  fg: string;
  disabled: boolean;
  busy?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled, busy: Boolean(busy) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 36,
        borderRadius: 18,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: bg,
        opacity: disabled ? 0.4 : pressed ? PARTS_METRICS.pressOpacity : 1,
      })}
    >
      {busy ? <ActivityIndicator size="small" color={fg} /> : null}
      <Text variant="chatBodyStrong" style={{ fontSize: 15, fontWeight: '600', color: fg }}>
        {title}
      </Text>
    </Pressable>
  );
}

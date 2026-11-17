import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Card, SourceChip, StatusTag, TOUCH_MIN } from '../../components/display';
import { Text, useTheme } from '../../theme';
import type { ItemView } from './lectureModel';

/**
 * 말로 한 공지 카드(S-10). 글은 모두 lectureModel이 DB 칸에서 만든 것이고, 들은 문장만 받아쓴 원문 인용이다.
 * 읽는 순서(VoiceOver)는 화면 순서와 같다: 태그 → 제목 → 날짜 → 기존·들은 시각 → 확인 필요 이유 → 들은 문장 → 날짜 고르기 → 버튼·결과.
 */
export function LectureItemCard({
  view,
  picked,
  onPick,
  onDecide,
  onUndo,
}: {
  view: ItemView;
  picked: string | null;
  onPick: (ymd: string) => void;
  onDecide: (d: 'approve' | 'ignore') => Promise<void>;
  onUndo: () => Promise<void>;
}) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const run = async (f: () => Promise<void>) => {
    setBusy(true);
    setFailed(false);
    try {
      await f();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <StatusTag tone={view.tag.tone}>{view.tag.label}</StatusTag>
        <SourceChip>구두 공지</SourceChip>
        {view.needsCheck ? <StatusTag tone="check">확인 필요</StatusTag> : null}
      </View>
      <Text variant="bodyStrong" style={{ fontWeight: '700', marginTop: 10 }}>
        {view.title}
      </Text>
      <Text variant="subhead" plain style={{ marginTop: 4 }}>
        {view.whenLine}
      </Text>
      <Text variant="subhead" plain style={{ color: colors.fg2, marginTop: 2 }}>
        {[view.previousLine, view.heardLine].filter(Boolean).join(' · ')}
      </Text>
      {view.reason ? (
        <Text variant="footnote" style={{ color: colors.chkFg, marginTop: 6 }}>
          {view.reason}
        </Text>
      ) : null}
      <Text variant="footnote" style={{ color: colors.fg2, marginTop: 8 }}>
        들은 문장
      </Text>
      <Text variant="subhead">{`“${view.quote}”`}</Text>

      {view.choices && view.stage === 'decide' ? (
        <View style={{ marginTop: 10 }}>
          <Text variant="footnote" style={{ color: colors.fg2 }}>
            날짜를 골라 주세요
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
            {view.choices.map((c) => {
              const on = picked === c.ymd;
              return (
                <Pressable
                  key={c.ymd}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => onPick(c.ymd)}
                  style={{
                    minHeight: TOUCH_MIN,
                    paddingHorizontal: 16,
                    borderRadius: 22,
                    justifyContent: 'center',
                    backgroundColor: on ? colors.accent : colors.fill,
                  }}
                >
                  <Text
                    variant="subhead"
                    plain
                    style={{ color: on ? colors.accentFg : colors.fg, fontWeight: '600' }}
                  >
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {view.stage === 'decide' ? (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Button
            title="등록"
            disabled={busy || !view.canApprove}
            onPress={() => void run(() => onDecide('approve'))}
          />
          <Button
            variant="secondary"
            title="무시"
            disabled={busy}
            onPress={() => void run(() => onDecide('ignore'))}
          />
        </View>
      ) : view.result ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 12,
          }}
        >
          <Text
            variant="subhead"
            plain
            accessibilityLiveRegion="polite"
            style={{ flex: 1, fontWeight: '600' }}
          >
            {view.result}
          </Text>
          {view.canUndo ? (
            <Button
              variant="ghost"
              title="되돌리기"
              disabled={busy}
              onPress={() => void run(onUndo)}
            />
          ) : null}
        </View>
      ) : null}
      {view.stage === 'decide' && view.choices && !view.canApprove ? (
        <Text variant="footnote" style={{ color: colors.fg3, marginTop: 6 }}>
          날짜를 고르면 등록할 수 있어요
        </Text>
      ) : null}
      {failed ? (
        <Text
          variant="footnote"
          accessibilityRole="alert"
          style={{ color: colors.destructive, marginTop: 6 }}
        >
          저장하지 못했어요. 다시 시도해 주세요.
        </Text>
      ) : null}
    </Card>
  );
}

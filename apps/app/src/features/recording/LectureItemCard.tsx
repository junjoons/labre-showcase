import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Card, SourceChip, StatusTag, TOUCH_MIN } from '../../components/display';
import { Icon } from '../../components/icons';
import { Text, useTheme } from '../../theme';
import type { ItemView } from './lectureModel';
import { QuoteBlock } from './recordingParts';

/**
 * 말로 한 공지 카드(S-10). 글은 모두 lectureModel이 DB 칸에서 만든 것이고, 들은 문장만 받아쓴 원문 인용이다.
 * 모양(D-239): 정리 화면의 다른 카드·대화 수업 정리 카드와 같은 가족(모서리 22·여백 16·bodyStrong 제목·칩), 들은 문장은 인용 모양.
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
    <Card kind="panel">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <StatusTag tone={view.tag.tone}>{view.tag.label}</StatusTag>
        <SourceChip>구두 공지</SourceChip>
        {view.needsCheck ? <StatusTag tone="check">확인 필요</StatusTag> : null}
      </View>
      <View style={{ gap: 2 }}>
        <Text variant="bodyStrong" style={{ fontWeight: '700' }}>
          {view.title}
        </Text>
        <Text variant="headline" plain>
          {view.whenLine}
        </Text>
        <Text variant="meta" plain style={{ color: colors.fg2 }}>
          {[view.previousLine, view.heardLine].filter(Boolean).join(' · ')}
        </Text>
      </View>
      {view.reason ? (
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
          <View style={{ paddingTop: 2 }}>
            <Icon name="alert" size={16} color={colors.chkFg} />
          </View>
          <Text variant="footnote" style={{ color: colors.chkFg, flex: 1 }}>
            {view.reason}
          </Text>
        </View>
      ) : null}
      <QuoteBlock label="들은 문장" quote={view.quote} />

      {view.choices && view.stage === 'decide' ? (
        <View style={{ gap: 6 }}>
          <Text variant="footnote" style={{ color: colors.fg2 }}>
            날짜를 골라 주세요
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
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
                    borderRadius: TOUCH_MIN / 2,
                    justifyContent: 'center',
                    borderWidth: 1.5,
                    borderColor: on ? colors.accent : colors.sep,
                    backgroundColor: on ? colors.accentSoft : 'transparent',
                  }}
                >
                  <Text
                    variant="subhead"
                    plain
                    style={{ color: on ? colors.accentText : colors.fg, fontWeight: '600' }}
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
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 2 }}>
          <Button
            variant="primary"
            layout="card"
            title="등록"
            disabled={busy || !view.canApprove}
            onPress={() => void run(() => onDecide('approve'))}
          />
          <Button
            variant="secondary"
            layout="card"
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
            gap: 8,
            borderRadius: 14,
            paddingVertical: 8,
            paddingLeft: 12,
            paddingRight: view.canUndo ? 4 : 12,
            backgroundColor: colors.fill,
          }}
        >
          <Icon
            name={view.stage === 'failed' ? 'alert' : 'check'}
            size={16}
            color={view.stage === 'failed' ? colors.destructive : colors.fg2}
          />
          <Text
            variant="subhead"
            plain
            accessibilityLiveRegion="polite"
            style={{ flex: 1, fontWeight: '600', paddingVertical: 4 }}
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
        <Text variant="footnote" style={{ color: colors.fg3 }}>
          날짜를 고르면 등록할 수 있어요
        </Text>
      ) : null}
      {failed ? (
        <Text variant="footnote" accessibilityRole="alert" style={{ color: colors.destructive }}>
          저장하지 못했어요. 다시 시도해 주세요.
        </Text>
      ) : null}
    </Card>
  );
}

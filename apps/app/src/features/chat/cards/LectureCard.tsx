import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Button } from '../../../components/display';
import { Icon } from '../../../components/icons';
import { useData } from '../../../data';
import { Text, useTheme } from '../../../theme';
import { lectureCardView, type LectureCardView } from '../../recording/lectureModel';
import { lectureCardTone } from '../../recording/recordDoneView';
import { Panel } from '../../recording/recordingParts';

/**
 * 대화방 수업 정리 카드(말풍선 card_ref lecture:<녹음 id> 아래, D-220).
 * 과목·수업 날·길이·확인할 일정 건수는 DB 칸에서 템플릿으로 만든다. [정리 보기]는 그 녹음의 S-10을 연다.
 * 녹음이나 후보를 읽지 못하면 카드를 그리지 않는다(위 말풍선만 남는다).
 * 모양(D-239): 작업 진행 카드와 같은 가족(받은 말풍선 색·모서리 22·여백 16, footnote 이름표 + bodyStrong 제목),
 * 정리 화면의 일정 확인 카드와 같은 반경·글자 위계. 정할 일정이 남았으면 건수 줄을 확인 색으로.
 */
export function LectureCard({ recordingId }: { recordingId: string }) {
  const { colors } = useTheme();
  const data = useData();
  const router = useRouter();
  const [view, setView] = useState<
    (LectureCardView & { tone: ReturnType<typeof lectureCardTone> }) | null
  >(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      data.getRecordings({ ids: [recordingId] }),
      data.getLectureItems(recordingId),
    ]).then(
      ([rows, items]) =>
        alive &&
        setView(
          rows[0] ? { ...lectureCardView(rows[0], items), tone: lectureCardTone(items) } : null,
        ),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [data, recordingId]);

  if (!view) return null;
  const tint =
    view.tone === 'check' ? colors.chkFg : view.tone === 'done' ? colors.accentText : colors.fg2;
  return (
    <Panel tone="bubble">
      <View style={{ gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="mic" size={14} color={colors.recFg} strokeWidth={2.2} />
          <Text variant="footnote" style={{ color: colors.fg2 }}>
            수업 녹음
          </Text>
        </View>
        <Text variant="bodyStrong" style={{ fontWeight: '700' }}>
          {view.title}
        </Text>
        <Text variant="meta" plain style={{ color: colors.fg2 }}>
          {view.sub}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon
          name={view.tone === 'done' ? 'check' : 'calendar'}
          size={18}
          color={tint}
          strokeWidth={2.2}
        />
        <Text
          variant="subhead"
          style={{
            flex: 1,
            color: view.tone === 'none' ? colors.fg2 : colors.fg,
            fontWeight: '600',
          }}
        >
          {view.countLine}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button
          variant="secondary"
          title="정리 보기"
          onPress={() => router.push({ pathname: '/record-done', params: { id: recordingId } })}
        />
      </View>
    </Panel>
  );
}

import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Card, Button } from '../../../components/display';
import { useData } from '../../../data';
import { Text, useTheme } from '../../../theme';
import { lectureCardView, type LectureCardView } from '../../recording/lectureModel';

/**
 * 대화방 수업 정리 카드(말풍선 card_ref lecture:<녹음 id> 아래, D-220).
 * 과목·수업 날·길이·확인할 일정 건수는 DB 칸에서 템플릿으로 만든다. [정리 보기]는 그 녹음의 S-10을 연다.
 * 녹음이나 후보를 읽지 못하면 카드를 그리지 않는다(위 말풍선만 남는다).
 */
export function LectureCard({ recordingId }: { recordingId: string }) {
  const { colors } = useTheme();
  const data = useData();
  const router = useRouter();
  const [view, setView] = useState<LectureCardView | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      data.getRecordings({ ids: [recordingId] }),
      data.getLectureItems(recordingId),
    ]).then(
      ([rows, items]) => alive && setView(rows[0] ? lectureCardView(rows[0], items) : null),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [data, recordingId]);

  if (!view) return null;
  return (
    <Card kind="chat">
      <Text variant="bodyStrong" style={{ fontWeight: '700' }}>
        {view.title}
      </Text>
      <Text variant="subhead" plain style={{ color: colors.fg2, marginTop: 4 }}>
        {view.sub}
      </Text>
      <Text variant="subhead" style={{ marginTop: 2 }}>
        {view.countLine}
      </Text>
      <View style={{ marginTop: 12, alignSelf: 'flex-start' }}>
        <Button
          variant="secondary"
          title="정리 보기"
          onPress={() => router.push({ pathname: '/record-done', params: { id: recordingId } })}
        />
      </View>
    </Card>
  );
}

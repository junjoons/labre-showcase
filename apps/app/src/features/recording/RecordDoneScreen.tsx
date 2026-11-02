import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { StatusTag, TOUCH_MIN } from '../../components/display';
import { Text, useTheme } from '../../theme';
import { decideNotice, noticeResultText, undoNotice, type NoticeDecision } from './recordingModel';

export function RecordDoneScreen() {
  const { colors } = useTheme();
  const [decision, setDecision] = useState<NoticeDecision>('pending');
  const [showNonNotice, setShowNonNotice] = useState(false);
  const result = noticeResultText(decision);

  const actionBtn = {
    flex: 1,
    minHeight: TOUCH_MIN,
    borderRadius: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.grouped }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: 56,
          paddingHorizontal: 16,
        }}
      >
        <Text size={17} style={{ fontWeight: '600' }}>
          수업 녹음 끝
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="닫기"
          onPress={() => router.back()}
          style={{
            minWidth: TOUCH_MIN,
            minHeight: TOUCH_MIN,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text size={17} style={{ color: colors.fg2 }}>
            ✕
          </Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <Text size={13} style={{ color: colors.fg2 }}>
          회로이론 · 10:30–11:45 · 1시간 15분
        </Text>
        <Text size={28} style={{ fontWeight: '700', marginTop: 6 }}>
          공지 1건을 찾았어요
        </Text>

        <View
          style={{
            marginTop: 16,
            borderRadius: 20,
            backgroundColor: colors.bg,
            padding: 16,
            gap: 10,
          }}
        >
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <StatusTag tone="changed">변경</StatusTag>
            <StatusTag tone="fill">구두 공지</StatusTag>
          </View>
          <Text size={17} style={{ fontWeight: '600' }}>
            구두 공지 1건: 회로이론 퀴즈 3/25(수)로 변경. 등록할까요?
          </Text>
          <Text size={14} style={{ color: colors.fg2 }}>
            기존 3/20(금) · 11:02에 들음
          </Text>
          <Text size={14}>들은 문장: “퀴즈는 20일 말고 25일에 보겠습니다.”</Text>
          <Text size={13} style={{ color: colors.fg2 }}>
            확신도 높음 · 0.91
          </Text>

          {decision === 'pending' ? (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setDecision(decideNotice(decision, 'registered'))}
                style={{ ...actionBtn, backgroundColor: colors.accent }}
              >
                <Text size={17} style={{ color: colors.accentFg, fontWeight: '600' }}>
                  등록
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setDecision(decideNotice(decision, 'ignored'))}
                style={{ ...actionBtn, backgroundColor: colors.fill }}
              >
                <Text size={17} style={{ fontWeight: '600' }}>
                  무시
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={{ gap: 8, marginTop: 4 }}>
              <Text size={15} style={{ color: colors.accentText }}>
                {result}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setDecision(undoNotice())}
                style={{
                  ...actionBtn,
                  flex: 0,
                  alignSelf: 'flex-start',
                  paddingHorizontal: 16,
                  backgroundColor: colors.fill,
                }}
              >
                <Text size={15} style={{ fontWeight: '600' }}>
                  되돌리기
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => setShowNonNotice((v) => !v)}
          style={{ marginTop: 14, minHeight: TOUCH_MIN, justifyContent: 'center' }}
        >
          <Text size={15} style={{ color: colors.fg2 }}>
            공지 아닌 것으로 본 문장 1건 · 교재 페이지 안내
          </Text>
        </Pressable>
        {showNonNotice ? (
          <Text size={14} style={{ color: colors.fg2 }}>
            10:47 · 마감이나 날짜가 없는 안내라 일정에 넣지 않았어요. 공지라면 알려주세요.
          </Text>
        ) : null}

        <Text size={13} style={{ color: colors.fg3, marginTop: 20 }}>
          녹음 파일은 방금 지웠어요
        </Text>
        <Text size={13} style={{ color: colors.fg3 }}>
          공지로 찾은 문장만 남겨요. 수업 내용 전체는 저장하지 않아요.
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={{
            marginTop: 20,
            minHeight: TOUCH_MIN,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Text size={17} style={{ color: colors.accent, fontWeight: '600' }}>
            대화로 돌아가기
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

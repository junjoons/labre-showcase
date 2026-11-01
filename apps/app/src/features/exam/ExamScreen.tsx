import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { SourceChip, StatusTag, TOUCH_MIN } from '../../components/display';
import { Text, useTheme } from '../../theme';
import { EXAM_MATERIALS, copyConfirmText, linksToCopy } from './examModel';

export function ExamScreen() {
  const { colors } = useTheme();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  async function copyLinks() {
    await Clipboard.setStringAsync(linksToCopy(EXAM_MATERIALS));
    setCopied(copyConfirmText(EXAM_MATERIALS.length));
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 56 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="뒤로"
          onPress={() => router.back()}
          style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
        >
          <Text size={15} style={{ color: colors.accent }}>
            ‹ 뒤로
          </Text>
        </Pressable>
        <Text size={13} style={{ color: colors.fg2 }}>
          4월 9일 기준
        </Text>
        <View style={{ width: 48 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <StatusTag tone="check">시험</StatusTag>
          <SourceChip>구두 공지 + LMS</SourceChip>
        </View>
        <Text size={30} style={{ fontWeight: '800', marginTop: 10 }}>
          회로이론 중간고사
        </Text>

        <View
          style={{
            marginTop: 16,
            borderRadius: 20,
            backgroundColor: colors.grouped,
            padding: 16,
            gap: 10,
          }}
        >
          <Text size={14}>{'언제  4월 22일 (목) 10:30'}</Text>
          <Text size={14}>{'어디서  강의실 추후 공지'}</Text>
          <Text size={14}>{'범위  1–7주차 · 교재 1–5장'}</Text>
          <Text size={13} style={{ color: colors.fg2 }}>
            출처 교수님 수업 중 공지 (4/8) · LMS 공지 (4/9)
          </Text>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="원문 보기"
            style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
          >
            <Text size={15} style={{ color: colors.accent }}>
              원문 보기 ›
            </Text>
          </Pressable>
        </View>

        <Text size={20} style={{ fontWeight: '700', marginTop: 24 }}>
          해당 주차 강의자료 7개
        </Text>
        <View style={{ marginTop: 10, borderRadius: 18, backgroundColor: colors.grouped }}>
          {EXAM_MATERIALS.map((m, i) => (
            <View
              key={m.week}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 14,
                paddingVertical: 12,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: colors.sep,
                gap: 10,
              }}
            >
              <Text size={13} style={{ color: colors.fg2, width: 48 }}>{`${m.week}주차`}</Text>
              <Text size={15} style={{ flex: 1 }}>
                {m.name}
              </Text>
              <Text size={13} style={{ color: colors.fg3 }}>
                {m.size}
              </Text>
            </View>
          ))}
        </View>

        <Text size={14} style={{ color: colors.fg2, marginTop: 16 }}>
          Labre는 범위만 모아 드려요. 공부는 쓰시는 도구에서.
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => setSheetOpen(true)}
          style={{
            marginTop: 20,
            minHeight: 50,
            borderRadius: 25,
            backgroundColor: colors.accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text size={17} style={{ color: colors.accentFg, fontWeight: '600' }}>
            공부 도구로 보내기
          </Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={sheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSheetOpen(false)}
      >
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim }}>
          <View
            style={{
              backgroundColor: colors.bg,
              borderTopLeftRadius: 36,
              borderTopRightRadius: 36,
              padding: 20,
              gap: 12,
            }}
          >
            <Text size={20} style={{ fontWeight: '700' }}>
              범위와 자료 7개 보내기
            </Text>
            <Text size={14} style={{ color: colors.fg2 }}>
              시험 날짜, 범위, 강의자료 링크만 넘겨요.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={copyLinks}
              style={{
                minHeight: 50,
                borderRadius: 25,
                backgroundColor: colors.fill,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text size={17} style={{ fontWeight: '600' }}>
                링크 모두 복사
              </Text>
            </Pressable>
            {copied ? (
              <Text size={14} style={{ color: colors.accentText }}>
                {copied}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setSheetOpen(false);
                setCopied(null);
              }}
              style={{ minHeight: TOUCH_MIN, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text size={17} style={{ color: colors.fg2 }}>
                닫기
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

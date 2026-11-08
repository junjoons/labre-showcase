import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { Card, SectionLabel, SourceChip, StatusTag, TOUCH_MIN } from '../../components/display';
import { Text, useTheme } from '../../theme';
import { EXAM_MATERIALS, copyConfirmText, linksToCopy } from './examModel';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';

export function ExamScreen() {
  const { colors } = useTheme();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  async function copyLinks() {
    await Clipboard.setStringAsync(linksToCopy(EXAM_MATERIALS));
    setCopied(copyConfirmText(EXAM_MATERIALS.length));
  }

  return (
    <Screen tone="grouped">
      <ScreenHeader
        center={
          <Text variant="subhead" style={{ color: colors.fg2 }}>
            4월 9일 기준
          </Text>
        }
      />

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingTop: 6, paddingBottom: 40, gap: 16 }}
      >
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <StatusTag tone="fill">시험</StatusTag>
          <SourceChip>구두 공지 + LMS</SourceChip>
        </View>
        <Text variant="title1" style={{ fontWeight: '800' }} accessibilityRole="header">
          회로이론 중간고사
        </Text>

        <Card>
          {[
            ['언제', '4월 22일 (목) 10:30'],
            ['어디서', '강의실 추후 공지'],
            ['범위', '1–7주차 · 교재 1–5장'],
            ['출처', '교수님 수업 중 공지 (4/8) · LMS 공지 (4/9)'],
          ].map(([k, v]) => (
            <View
              key={k}
              style={{
                gap: 2,
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: colors.sep,
              }}
            >
              <Text variant="footnote" style={{ color: colors.fg2 }}>
                {k}
              </Text>
              <Text variant="body">{v}</Text>
            </View>
          ))}
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="원문 보기"
            style={{ minHeight: TOUCH_MIN, justifyContent: 'center' }}
          >
            <Text variant="body" style={{ color: colors.accentText, fontWeight: '600' }}>
              원문 보기 ›
            </Text>
          </Pressable>
        </Card>

        <View>
          <SectionLabel>해당 주차 강의자료 7개</SectionLabel>
          <Card style={{ paddingHorizontal: 0, paddingVertical: 0, overflow: 'hidden' }}>
            {EXAM_MATERIALS.map((m, i) => (
              <View
                key={m.week}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  minHeight: 56,
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: colors.sep,
                  gap: 10,
                }}
              >
                <Text variant="subhead" style={{ color: colors.fg2, width: 56 }}>
                  {`${m.week}주차`}
                </Text>
                <Text variant="body" style={{ flex: 1 }}>
                  {m.name}
                </Text>
                <Text variant="subhead" style={{ color: colors.fg3 }}>
                  {m.size}
                </Text>
              </View>
            ))}
          </Card>
        </View>

        <Text variant="subhead" style={{ color: colors.fg2 }}>
          Labre는 범위만 모아 드려요. 공부는 쓰시는 도구에서.
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => setSheetOpen(true)}
          style={{
            minHeight: 52,
            borderRadius: 25,
            backgroundColor: colors.accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text variant="headline" style={{ color: colors.accentFg, fontWeight: '600' }}>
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
            <Text variant="title2" style={{ fontWeight: '700' }}>
              범위와 자료 7개 보내기
            </Text>
            <Text variant="subhead" style={{ color: colors.fg2 }}>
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
              <Text variant="headline" style={{ fontWeight: '600' }}>
                링크 모두 복사
              </Text>
            </Pressable>
            {copied ? (
              <Text variant="subhead" style={{ color: colors.accentText }}>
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
              <Text variant="body" style={{ color: colors.fg2 }}>
                닫기
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

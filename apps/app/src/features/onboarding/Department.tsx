import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Segment, SectionLabel, Switch } from '../../components/input';
import { Button } from '../../components/display';
import { HeaderProgress } from './HeaderProgress';
import { inputTextProps, Text, useTheme } from '../../theme';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Icon } from '../../components/icons';

// S-03 학과·학년 (Onboarding-3). 데이터는 WF 3개 학과만 있다(전체 목록 미정).
export type Department = { name: string; college: string };

export const DEPARTMENTS: Department[] = [
  { name: '융합전자공학부', college: '공과대학' },
  { name: '전자공학부', college: '공과대학' },
  { name: '컴퓨터소프트웨어학부', college: '공과대학' },
];

export const GRADES = ['1학년', '2학년', '3학년', '4학년'];

export const INTERESTS = ['장학', '학사 일정·행사', '학생회 행사', '특강·설명회'];

// 이름 또는 단과대에 검색어가 포함되면 남긴다. 공백만 있는 검색어는 전체를 보인다.
export function filterDepartments(list: Department[], query: string): Department[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter(
    (d) => d.name.toLowerCase().includes(q) || d.college.toLowerCase().includes(q),
  );
}

export function Department({
  onNext,
  onBack,
}: {
  onNext: (v: { department: string; grade: number; interests: boolean[] }) => void;
  onBack: () => void;
}) {
  const { colors } = useTheme();
  const input = inputTextProps('body');
  const [query, setQuery] = useState('');
  const [dept, setDept] = useState(DEPARTMENTS[0]?.name ?? '');
  const [grade, setGrade] = useState(0);
  const [interests, setInterests] = useState<boolean[]>(INTERESTS.map(() => false));
  const shown = useMemo(() => filterDepartments(DEPARTMENTS, query), [query]);

  return (
    <Screen>
      <ScreenHeader onPress={onBack} trailing={<HeaderProgress step={3} />} />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 24, paddingBottom: 56, gap: 20 }}
      >
        <Text
          variant="title1"
          style={{ fontWeight: '700', lineHeight: 34 }}
          accessibilityRole="header"
        >
          {'학과와 학년을\n골라 주세요'}
        </Text>
        <Text variant="subhead" style={{ color: colors.fg2 }}>
          내 학과·학년에 해당하는 공지만 골라 드려요.
        </Text>

        <View>
          <SectionLabel>학과</SectionLabel>
          <TextInput
            accessibilityLabel="학과 이름 검색"
            placeholder="학과 이름 검색"
            placeholderTextColor={colors.fg3}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            {...input}
            style={[
              input.style,
              {
                minHeight: 44,
                borderRadius: 12,
                paddingHorizontal: 14,
                color: colors.fg,
                backgroundColor: colors.fill,
                marginBottom: 8,
              },
            ]}
          />
          <View style={{ borderRadius: 14, overflow: 'hidden', backgroundColor: colors.surface }}>
            {shown.map((d, i) => {
              const on = d.name === dept;
              return (
                <Pressable
                  key={d.name}
                  accessibilityRole="button"
                  accessibilityLabel={`${d.name}, ${d.college}`}
                  accessibilityState={{ selected: on }}
                  onPress={() => setDept(d.name)}
                  style={{
                    minHeight: 52,
                    paddingHorizontal: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderBottomWidth: i === shown.length - 1 ? 0 : 1,
                    borderBottomColor: colors.sep,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyStrong" style={{ fontWeight: on ? '700' : '400' }}>
                      {d.name}
                    </Text>
                    <Text variant="subhead" style={{ color: colors.fg2 }}>
                      {d.college}
                    </Text>
                  </View>
                  {on ? <Icon name="check" size={20} color={colors.accentText} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        <View>
          <SectionLabel>학년</SectionLabel>
          <Segment label="학년" options={GRADES} value={grade} onChange={setGrade} />
        </View>

        <View>
          <SectionLabel>관심 항목 (선택)</SectionLabel>
          <View style={{ borderRadius: 14, overflow: 'hidden', backgroundColor: colors.surface }}>
            {INTERESTS.map((label, i) => (
              <View
                key={label}
                style={{
                  minHeight: 52,
                  paddingLeft: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderBottomWidth: i === INTERESTS.length - 1 ? 0 : 1,
                  borderBottomColor: colors.sep,
                }}
              >
                <Text variant="body" style={{ flex: 1 }}>
                  {label}
                </Text>
                <Switch
                  label={label}
                  value={!!interests[i]}
                  onChange={(v) => setInterests((prev) => prev.map((x, j) => (j === i ? v : x)))}
                />
              </View>
            ))}
          </View>
          <Text variant="subhead" style={{ color: colors.fg2, marginTop: 8 }}>
            기본으로는 LMS와 학과 필수 공지만 알려드려요. 나중에 설정에서 켤 수 있어요.
          </Text>
        </View>

        <Button
          large
          title="다음"
          onPress={() => onNext({ department: dept, grade: grade + 1, interests })}
        />
      </ScrollView>
    </Screen>
  );
}

import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Segment, SectionLabel, TextField } from '../../components/input';
import { Button } from '../../components/display';
import { HeaderProgress } from './HeaderProgress';
import { stepNumber } from './onboardingModel';
import { Text, useTheme } from '../../theme';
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
  /** department ''·gradeIndex -1은 고르지 않음. 저장은 호출한 쪽 몫(D-250). */
  onNext: (v: { department: string; gradeIndex: number }) => void;
  onBack: () => void;
}) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  // 처음부터 골라 두지 않는다. 고르지 않고 넘어가면 저장하지 않는다(대체값으로 남기지 않음).
  const [dept, setDept] = useState('');
  const [grade, setGrade] = useState(-1);
  const shown = useMemo(() => filterDepartments(DEPARTMENTS, query), [query]);

  return (
    <Screen>
      <ScreenHeader
        onPress={onBack}
        trailing={<HeaderProgress step={stepNumber('/onboarding/department')} />}
      />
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
          <TextField
            label="학과 이름 검색"
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            style={{ marginBottom: 8 }}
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

        <Button title="다음" onPress={() => onNext({ department: dept, gradeIndex: grade })} />
      </ScrollView>
    </Screen>
  );
}

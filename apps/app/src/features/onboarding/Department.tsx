import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { ProgressBar, Segment, SectionLabel, Switch } from '../../components/input';
import { Text, useTheme } from '../../theme';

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
  nextLabel = '다음',
}: {
  onNext: (v: { department: string; grade: number; interests: boolean[] }) => void;
  onBack: () => void;
  nextLabel?: string;
}) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [dept, setDept] = useState(DEPARTMENTS[0]?.name ?? '');
  const [grade, setGrade] = useState(0);
  const [interests, setInterests] = useState<boolean[]>(INTERESTS.map(() => false));
  const shown = useMemo(() => filterDepartments(DEPARTMENTS, query), [query]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 24, paddingTop: 64, gap: 20 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="뒤로"
          onPress={onBack}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text size={22}>‹</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <ProgressBar step={3} total={3} />
        </View>
      </View>

      <Text size={26} style={{ fontWeight: '700', lineHeight: 34 }} accessibilityRole="header">
        {'학과와 학년을\n골라 주세요'}
      </Text>
      <Text size={15} style={{ color: colors.fg2 }}>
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
          style={{
            minHeight: 44,
            borderRadius: 12,
            paddingHorizontal: 14,
            fontSize: 16,
            color: colors.fg,
            backgroundColor: colors.fill,
            marginBottom: 8,
          }}
        />
        <View style={{ borderRadius: 14, overflow: 'hidden', backgroundColor: colors.surface }}>
          {shown.map((d) => {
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
                  borderBottomWidth: 1,
                  borderBottomColor: colors.sep,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text size={16} style={{ fontWeight: on ? '700' : '400' }}>
                    {d.name}
                  </Text>
                  <Text size={13} style={{ color: colors.fg2 }}>
                    {d.college}
                  </Text>
                </View>
                {on ? <Text style={{ color: colors.accentText, fontWeight: '700' }}>✓</Text> : null}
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
                borderBottomWidth: 1,
                borderBottomColor: colors.sep,
              }}
            >
              <Text size={16} style={{ flex: 1 }}>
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
        <Text size={13} style={{ color: colors.fg2, marginTop: 8 }}>
          기본으로는 LMS와 학과 필수 공지만 알려드려요. 나중에 설정에서 켤 수 있어요.
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={nextLabel}
        onPress={() => onNext({ department: dept, grade: grade + 1, interests })}
        style={{
          minHeight: 52,
          borderRadius: 26,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.accent,
        }}
      >
        <Text size={17} style={{ color: colors.accentFg, fontWeight: '600' }}>
          {nextLabel}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

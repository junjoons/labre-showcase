import { useMemo } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Icon } from '../../components/icons';
import { BottomSheet } from '../../components/input';
import { Text, useTheme } from '../../theme';
import { CourseTile } from './CourseTile';
import {
  COURSE_SHEET,
  COURSE_SHEET_COPY,
  courseSheetMaxHeight,
  courseSheetNoneRow,
  courseSheetRows,
  type CourseSheetRow,
} from './courseSheetModel';
import { ROW } from './recordingTokens';
import { useCourseChoices } from './useCourseChoices';

export interface CourseSheetProps {
  visible: boolean;
  selected: string | null;
  onPick: (name: string | null) => void;
  onClose: () => void;
}

/**
 * 과목 고르기 시트(D-556): 공용 BottomSheet 위에 과목 칸(36) + 이름 줄 목록과 맨 아래 '과목 없음'(점선 칸)을 얹는다.
 * 목록은 data.getCourses로 한 번 읽고, 못 읽어도 안내 한 줄과 '과목 없음'만으로 열린다.
 */
export function CourseSheet({ visible, selected, onPick, onClose }: CourseSheetProps) {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const { courses, failed } = useCourseChoices();
  const rows = useMemo(() => courseSheetRows(courses, selected), [courses, selected]);
  const noneRow = useMemo(() => courseSheetNoneRow(selected), [selected]);

  return (
    <BottomSheet
      visible={visible}
      title={COURSE_SHEET_COPY.title}
      cancelLabel={COURSE_SHEET_COPY.cancel}
      onCancel={onClose}
    >
      {failed ? (
        <View>
          <Text
            variant="meta"
            style={{
              fontSize: COURSE_SHEET.failed.size,
              lineHeight: COURSE_SHEET.failed.leading,
              color: colors[COURSE_SHEET.failed.colorToken],
              marginBottom: COURSE_SHEET.failed.marginBottom,
            }}
          >
            {COURSE_SHEET_COPY.failed}
          </Text>
          <CourseRow row={noneRow} onPick={onPick} onClose={onClose} />
        </View>
      ) : (
        <ScrollView style={{ maxHeight: courseSheetMaxHeight(height) }} bounces={false}>
          {rows.map((row, index) => (
            <View key={row.key}>
              {index > 0 ? (
                <View
                  style={{
                    height: COURSE_SHEET.sep.height,
                    marginLeft: COURSE_SHEET.sep.left,
                    backgroundColor: colors[COURSE_SHEET.sep.colorToken],
                  }}
                />
              ) : null}
              <CourseRow row={row} onPick={onPick} onClose={onClose} />
            </View>
          ))}
        </ScrollView>
      )}
    </BottomSheet>
  );
}

function CourseRow({
  row,
  onPick,
  onClose,
}: {
  row: CourseSheetRow;
  onPick: (name: string | null) => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={row.label}
      accessibilityState={{ selected: row.selected }}
      onPress={() => {
        onPick(row.name);
        onClose();
      }}
      style={({ pressed }) => ({
        minHeight: COURSE_SHEET.row.minHeight,
        paddingHorizontal: COURSE_SHEET.row.padX,
        paddingVertical: COURSE_SHEET.row.padY,
        flexDirection: 'row',
        alignItems: 'center',
        gap: ROW.gap,
        opacity: pressed ? COURSE_SHEET.row.pressedOpacity : COURSE_SHEET.row.idleOpacity,
      })}
    >
      <CourseTile course={row.name} size={ROW.tile} />
      <Text
        variant="chatBodyStrong"
        plain
        numberOfLines={COURSE_SHEET.row.nameLines}
        ellipsizeMode="tail"
        style={{
          flex: 1,
          fontSize: ROW.title.size,
          lineHeight: ROW.title.leading,
          fontWeight: ROW.title.weight,
          color: colors.fg,
        }}
      >
        {row.label}
      </Text>
      {row.selected ? (
        <Icon
          name="check"
          size={COURSE_SHEET.check.size}
          strokeWidth={COURSE_SHEET.check.strokeWidth}
          color={colors[COURSE_SHEET.check.colorToken]}
        />
      ) : null}
    </Pressable>
  );
}

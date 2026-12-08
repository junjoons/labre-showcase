import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Icon } from '../../components/icons';
import type { RecordingRow } from '../../data/recordings';
import { RADIUS, Text, useTheme } from '../../theme';
import { CourseTile } from './CourseTile';
import { listRowOf } from './recordingListModel';
import type { Manifest } from './recordingModel';
import { ROW } from './recordingTokens';
import type { UploadProgress } from './upload';

const ROW_TILE_TOP = 1;
const ROW_SEP_HEIGHT = 1;
const ROW_STATUS_ICON = 16;
const ROW_RETRY_PRESSED_OPACITY = 0.7;
const RETRY_LABEL = '다시 올리기';

export interface RecordingListRowProps {
  manifest: Manifest;
  row: RecordingRow | null;
  progress: UploadProgress;
  showSeparator: boolean;
  onRetry: () => void;
}

/**
 * 녹음 대기 화면 흰 줄 목록 한 건(D-562, 확정 시안 B+).
 * 왼쪽 과목 칸 36·가운데 제목/아랫줄/상태 줄(+다시 올리기)·오른쪽 화살표 18.
 */
export function RecordingListRow({
  manifest,
  row,
  progress,
  showSeparator,
  onRetry,
}: RecordingListRowProps) {
  const { colors } = useTheme();
  const item = listRowOf(manifest, row, progress);
  const status = item.status;
  const a11yLabel = [item.title, item.sub, status.text]
    .filter(Boolean)
    .join(', ')
    .replace(/ · /g, ', ');

  return (
    <View>
      {showSeparator ? (
        <View
          style={{
            height: ROW_SEP_HEIGHT,
            marginLeft: ROW.sepLeft,
            backgroundColor: colors.sep,
          }}
        />
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={a11yLabel}
        accessibilityHint="정리 보기"
        onPress={() => router.push({ pathname: '/record-done', params: { id: manifest.id } })}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: ROW.gap,
          paddingHorizontal: ROW.padX,
          paddingTop: ROW.padY,
          paddingBottom: status.canRetry ? 0 : ROW.padY,
          backgroundColor: pressed ? colors.fill : 'transparent',
        })}
      >
        <View style={{ marginTop: ROW_TILE_TOP }}>
          <CourseTile course={item.course} size={ROW.tile} />
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            variant="chatBodyStrong"
            plain
            numberOfLines={1}
            ellipsizeMode="tail"
            style={{
              fontSize: ROW.title.size,
              lineHeight: ROW.title.leading,
              fontWeight: ROW.title.weight,
              color: colors.fg,
            }}
          >
            {item.title}
          </Text>

          {item.sub ? (
            <Text
              variant="meta"
              plain
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{
                fontSize: ROW.sub.size,
                lineHeight: ROW.sub.leading,
                color: colors[ROW.sub.colorToken],
                marginTop: ROW.sub.marginTop,
              }}
            >
              {item.sub}
            </Text>
          ) : null}

          <RowStatus status={status} />
        </View>

        <View style={{ alignSelf: 'center', flexShrink: 0 }}>
          <Icon name="chevron-right" size={ROW.chev.size} color={colors[ROW.chev.colorToken]} />
        </View>
      </Pressable>

      {status.canRetry ? (
        <View
          style={{
            paddingLeft: ROW.sepLeft,
            paddingRight: ROW.padX,
            paddingTop: ROW.retry.marginTop,
            paddingBottom: ROW.padY,
            alignItems: 'flex-start',
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={RETRY_LABEL}
            hitSlop={{ top: ROW.retry.hit, bottom: ROW.retry.hit }}
            onPress={onRetry}
            style={({ pressed }) => ({
              minHeight: ROW.retry.h,
              paddingHorizontal: ROW.retry.padX,
              borderRadius: RADIUS.capsule,
              backgroundColor: colors[ROW.retry.bgToken],
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? ROW_RETRY_PRESSED_OPACITY : 1,
            })}
          >
            <Text
              variant="sectionLabel"
              style={{
                fontSize: ROW.retry.size,
                fontWeight: ROW.retry.weight,
                color: colors.fg,
              }}
            >
              {RETRY_LABEL}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function RowStatus({ status }: { status: ReturnType<typeof listRowOf>['status'] }) {
  const { colors } = useTheme();

  if (status.kind === 'progress') {
    return (
      <View
        style={{
          marginTop: ROW.status.marginTop,
          flexDirection: 'row',
          alignItems: 'center',
          gap: ROW.status.gap,
        }}
      >
        <Text
          variant="footnote"
          plain
          style={{
            fontSize: ROW.status.size,
            lineHeight: ROW.status.leading,
            color: colors[ROW.status.progressToken],
          }}
        >
          {status.text}
        </Text>
        {status.percent !== null ? (
          <View
            accessibilityElementsHidden
            style={{
              flex: 1,
              maxWidth: ROW.bar.maxW,
              height: ROW.bar.h,
              borderRadius: ROW.bar.radius,
              backgroundColor: colors.fill,
              marginLeft: ROW.bar.marginLeft,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${status.percent}%`,
                height: '100%',
                borderRadius: ROW.bar.radius,
                backgroundColor: colors.accentText,
              }}
            />
          </View>
        ) : null}
      </View>
    );
  }

  if (status.kind === 'done') {
    const doneColor = colors[ROW.status.doneToken];
    return (
      <View
        style={{
          marginTop: ROW.status.marginTop,
          flexDirection: 'row',
          alignItems: 'center',
          gap: ROW.status.gap,
        }}
      >
        <Icon name="check" size={ROW_STATUS_ICON} color={doneColor} />
        <Text
          variant="tag"
          plain
          style={{
            fontSize: ROW.status.size,
            lineHeight: ROW.status.leading,
            fontWeight: ROW.status.doneWeight,
            color: doneColor,
          }}
        >
          {status.text}
        </Text>
      </View>
    );
  }

  const errColor = status.kind === 'warn' ? colors.chkFg : colors[ROW.status.errorToken];
  return (
    <View
      style={{
        marginTop: ROW.status.marginTop,
        flexDirection: 'row',
        alignItems: 'center',
        gap: ROW.status.gap,
      }}
    >
      <Icon name="alert" size={ROW_STATUS_ICON} color={errColor} />
      <Text
        variant="tag"
        plain
        style={{
          flex: 1,
          fontSize: ROW.status.size,
          lineHeight: ROW.status.leading,
          fontWeight: ROW.status.errorWeight,
          color: errColor,
        }}
      >
        {status.text}
      </Text>
    </View>
  );
}

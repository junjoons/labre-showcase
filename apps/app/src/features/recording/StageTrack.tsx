import { View } from 'react-native';
import { Text, useTheme } from '../../theme';
import { displayMs, type Recording } from './recordingModel';
import { trackDots, trackLabels } from './recordingStage';
import { STAGE } from './recordingTokens';

export interface StageTrackProps {
  rec: Recording;
  elapsedMs: number;
  /** 작은 화면에서 줄인 위 간격. 없으면 시안 치수. */
  marginTop?: number;
}

/**
 * 녹음 중 검은 무대의 전체 수업 진행 선(D-561, 시안 B+).
 * 지금까지의 수업 전체 폭 위에 중요 표시 점과 시작 시각·지금 라벨을 놓는다.
 */
export function StageTrack({ rec, elapsedMs, marginTop }: StageTrackProps) {
  const { scheme } = useTheme();
  const marksMs = rec.m.marks.map((k) => displayMs(rec.m, k));
  const dots = trackDots(marksMs, elapsedMs);
  const labels = trackLabels(rec);
  const ink = STAGE.ink[scheme];

  return (
    <View
      accessible
      accessibilityLabel={`지금까지의 수업에서 중요 표시 ${dots.length}개 자리`}
      style={{ width: '100%', marginTop: marginTop ?? STAGE.track.marginTop }}
    >
      <View
        style={{
          position: 'relative',
          width: '100%',
          height: STAGE.track.h,
          borderRadius: STAGE.track.radius,
          backgroundColor: STAGE.track.bg,
        }}
      >
        <View
          style={{
            width: '100%',
            height: STAGE.track.h,
            borderRadius: STAGE.track.radius,
            backgroundColor: STAGE.track.fill,
          }}
        />
        {dots.map((pct, i) => (
          <View
            key={`dot-${i}`}
            style={{
              position: 'absolute',
              left: `${pct}%`,
              top: STAGE.track.dotTop,
              marginLeft: -STAGE.track.dot / 2,
              width: STAGE.track.dot,
              height: STAGE.track.dot,
              borderRadius: STAGE.track.dot / 2,
              backgroundColor: STAGE.track.dotColor,
              borderWidth: STAGE.track.dotRing,
              borderColor: ink,
            }}
          />
        ))}
      </View>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: STAGE.track.label.marginTop,
        }}
      >
        <Text
          variant="footnote"
          plain
          style={{
            fontSize: STAGE.track.label.size,
            lineHeight: STAGE.track.label.leading,
            color: STAGE.track.label.color,
          }}
        >
          {labels.start}
        </Text>
        <Text
          variant="footnote"
          plain
          style={{
            fontSize: STAGE.track.label.size,
            lineHeight: STAGE.track.label.leading,
            color: STAGE.track.label.nowColor,
          }}
        >
          {labels.now}
        </Text>
      </View>
    </View>
  );
}

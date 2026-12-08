import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';
import { Icon } from '../../components/icons';
import type { RecordingRow } from '../../data/recordings';
import { SPACE, Text, useTheme } from '../../theme';
import { CourseTile } from './CourseTile';
import { overviewBars } from './levelSeries';
import { splitStatusPercent } from './recordDoneView';
import { savedCardOf, type SavedCardStatus } from './recordingListModel';
import { displayMs, totalMs, type Manifest } from './recordingModel';
import { HERO, ROW, SAVED, STAGE } from './recordingTokens';
import type { UploadProgress } from './upload';

const SAVED_CHECK_STROKE = 2.6;
const SAVED_WAVE_MIN_BAR = 2;
const SAVED_WAVE_PAD = 2;
const SAVED_PIN_STROKE = 1;

export interface SavedCardProps {
  manifest: Manifest;
  row: RecordingRow | null;
  progress: UploadProgress | null;
}

/**
 * 수업 끝난 뒤(수업 정리) 화면 머리 검은 저장 카드(D-563, 확정 시안 B+).
 * 과목 칸 40(검은 바탕용)·과목 이름·시각 줄·큰 길이·전체 소리 모양(levels 없으면 생략)·상태 줄.
 */
export function SavedCard({ manifest, row, progress }: SavedCardProps) {
  const { scheme } = useTheme();
  const card = savedCardOf(manifest, row, progress);
  const ink = STAGE.ink[scheme];
  const isLight = scheme === 'light';

  return (
    <View
      style={{
        marginTop: SAVED.marginTop,
        borderRadius: SAVED.radius,
        backgroundColor: ink,
        ...(isLight
          ? {
              shadowColor: STAGE.shadow.light.color,
              shadowOffset: { width: 0, height: STAGE.shadow.light.offsetY },
              shadowRadius: STAGE.shadow.light.radius,
              shadowOpacity: STAGE.shadow.light.opacity,
            }
          : null),
      }}
    >
      <View
        style={{
          borderRadius: SAVED.radius,
          backgroundColor: ink,
          overflow: 'hidden',
          paddingVertical: SAVED.pad.y,
          paddingHorizontal: SAVED.pad.x,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: HERO.gap }}>
          <CourseTile course={card.course} size={SAVED.tile} onStage />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              variant="chatBodyStrong"
              plain
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{
                fontSize: SAVED.name.size,
                lineHeight: SAVED.name.leading,
                fontWeight: SAVED.name.weight,
                color: SAVED.name.color,
              }}
            >
              {card.courseLabel}
            </Text>
            {card.timeLine ? (
              <Text
                variant="footnote"
                tabular
                style={{
                  fontSize: SAVED.time.size,
                  lineHeight: SAVED.time.leading,
                  color: SAVED.time.color,
                  letterSpacing: 0,
                }}
              >
                {card.timeLine}
              </Text>
            ) : null}
          </View>
        </View>

        <Text
          variant="timer"
          tabular
          accessibilityLabel={`녹음 길이 ${card.big}`}
          style={{
            fontSize: SAVED.big.size,
            lineHeight: SAVED.big.leading,
            fontWeight: SAVED.big.weight,
            color: SAVED.name.color,
            marginTop: SAVED.big.marginTop,
          }}
        >
          {card.big}
        </Text>

        <SavedWave manifest={manifest} />

        <SavedStatus status={card.status} />

        {!isLight ? (
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: SAVED.radius,
                borderWidth: STAGE.shadow.darkBorder.width,
                borderColor: STAGE.shadow.darkBorder.color,
              },
            ]}
          />
        ) : null}
      </View>
    </View>
  );
}

function SavedWave({ manifest }: { manifest: Manifest }) {
  const { width: windowWidth } = useWindowDimensions();
  const waveWidth = Math.max(0, windowWidth - SPACE.l * 2 - SAVED.pad.x * 2);
  const barCount = Math.floor((waveWidth + SAVED.wave.step - SAVED.wave.bar) / SAVED.wave.step);
  const bars = overviewBars(manifest.levels, barCount);

  if (!bars || bars.length === 0) return null;

  const availH = SAVED.wave.h - SAVED.wave.top;
  const maxAmp = Math.max(SAVED_WAVE_MIN_BAR, availH - SAVED_WAVE_PAD);
  const centerY = SAVED.wave.top + availH / 2;
  const barRadius = SAVED.wave.bar / 2;

  const durationMs = totalMs(manifest);
  const marks = Array.isArray(manifest.marks) ? manifest.marks : [];
  const flagW = STAGE.wave.pin.w;
  const flagH = STAGE.wave.pin.h;
  const flagY = (SAVED.wave.top - flagH) / 2;
  const maxPinX = Math.max(SAVED_PIN_STROKE / 2, waveWidth - flagW);
  const pins =
    durationMs > 0
      ? marks.map((k) => {
          const ratio = Math.min(1, Math.max(0, displayMs(manifest, k) / durationMs));
          return Math.min(maxPinX, Math.max(SAVED_PIN_STROKE / 2, ratio * waveWidth));
        })
      : [];

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        marginTop: SAVED.wave.marginTop,
        width: waveWidth,
        height: SAVED.wave.h,
      }}
    >
      <Svg width={waveWidth} height={SAVED.wave.h} accessibilityElementsHidden>
        {bars.map((v, i) => {
          if (v === null) return null;
          const h = Math.max(SAVED_WAVE_MIN_BAR, v * maxAmp);
          return (
            <Rect
              key={`bar-${i}`}
              x={i * SAVED.wave.step}
              y={centerY - h / 2}
              width={SAVED.wave.bar}
              height={h}
              rx={barRadius}
              ry={barRadius}
              fill={SAVED.wave.fill}
            />
          );
        })}
        {pins.map((pinX, i) => (
          <Line
            key={`pin-line-${i}`}
            x1={pinX}
            y1={flagY}
            x2={pinX}
            y2={SAVED.wave.h}
            stroke={HERO.wave.pin}
            strokeOpacity={HERO.wave.pinLineOpacity}
            strokeWidth={SAVED_PIN_STROKE}
          />
        ))}
        {pins.map((pinX, i) => (
          <Path
            key={`pin-flag-${i}`}
            d={`M ${pinX} ${flagY} L ${pinX + flagW} ${flagY + flagH / 2} L ${pinX} ${flagY + flagH} Z`}
            fill={HERO.wave.pin}
          />
        ))}
      </Svg>
    </View>
  );
}

function SavedStatus({ status }: { status: SavedCardStatus }) {
  if (status.kind === 'progress') {
    const parts = splitStatusPercent(status.label, status.percent);
    return (
      <View
        style={{
          marginTop: SAVED.up.marginTop,
          flexDirection: 'row',
          alignItems: 'center',
          gap: SAVED.up.gap,
        }}
      >
        {status.percent !== null ? (
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={status.label}
            accessibilityValue={{ min: 0, max: 100, now: status.percent }}
            style={{
              flex: 1,
              height: SAVED.up.barH,
              borderRadius: SAVED.up.barRadius,
              backgroundColor: SAVED.up.barBg,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${status.percent}%`,
                height: '100%',
                borderRadius: SAVED.up.barRadius,
                backgroundColor: SAVED.up.barFill,
              }}
            />
          </View>
        ) : null}
        <Text
          variant="meta"
          tabular
          style={{
            fontSize: SAVED.up.size,
            lineHeight: SAVED.up.leading,
            color: SAVED.up.color,
            letterSpacing: 0,
          }}
        >
          {parts.head}
          {parts.pct ? (
            <Text
              variant="meta"
              tabular
              style={{
                fontSize: SAVED.up.size,
                lineHeight: SAVED.up.leading,
                fontWeight: HERO.status.weight,
                color: SAVED.name.color,
                letterSpacing: 0,
              }}
            >
              {parts.pct}
            </Text>
          ) : null}
        </Text>
      </View>
    );
  }

  if (status.kind === 'done') {
    return (
      <View
        style={{
          marginTop: SAVED.up.marginTop,
          flexDirection: 'row',
          alignItems: 'center',
          gap: ROW.status.gap,
        }}
      >
        <Icon
          name="check"
          size={SAVED.up.size}
          strokeWidth={SAVED_CHECK_STROKE}
          color={SAVED.up.barFill}
        />
        <Text
          variant="meta"
          plain
          style={{
            fontSize: SAVED.up.size,
            lineHeight: SAVED.up.leading,
            fontWeight: HERO.status.weight,
            color: SAVED.up.barFill,
          }}
        >
          {status.label}
        </Text>
      </View>
    );
  }

  return (
    <View
      style={{
        marginTop: SAVED.up.marginTop,
        flexDirection: 'row',
        alignItems: 'center',
        gap: ROW.status.gap,
      }}
    >
      <Icon name="alert" size={SAVED.up.size} color={HERO.status.errColor} />
      <Text
        variant="meta"
        plain
        style={{
          flex: 1,
          fontSize: SAVED.up.size,
          lineHeight: SAVED.up.leading,
          fontWeight: HERO.status.weight,
          color: HERO.status.errColor,
        }}
      >
        {status.label}
      </Text>
    </View>
  );
}

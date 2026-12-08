import { router } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';
import { Icon } from '../../components/icons';
import type { RecordingRow } from '../../data/recordings';
import { RADIUS, Text, useTheme } from '../../theme';
import { CourseTile } from './CourseTile';
import { overviewBars } from './levelSeries';
import { heroSubOf, listRowOf } from './recordingListModel';
import { displayMs, totalMs, type Manifest } from './recordingModel';
import { HERO, ROW, STAGE } from './recordingTokens';
import type { UploadProgress } from './upload';

const HERO_SHADOW = {
  offsetY: 18,
  radius: 36,
  opacity: 0.45,
} as const;
const HERO_PRESSED_OPACITY = 0.85;
const HERO_STATUS_ICON = 15;
const HERO_CHECK_STROKE = 2.6;
const HERO_WAVE_MIN_BAR = 2;
const HERO_WAVE_PAD = 2;
const HERO_PIN_STROKE = 1;
const RETRY_LABEL = '다시 올리기';

export interface RecordingHeroProps {
  manifest: Manifest;
  row: RecordingRow | null;
  progress: UploadProgress;
  onRetry: () => void;
}

/**
 * 녹음 대기 화면 맨 위 검은 최근 녹음 카드(D-562, 확정 시안 B+).
 * 과목 칸 40(검은 바탕용)·제목·아랫줄(중요 표시 포함)·전체 파형(levels 없으면 생략)·상태 줄·다시 올리기.
 */
export function RecordingHero({ manifest, row, progress, onRetry }: RecordingHeroProps) {
  const { scheme } = useTheme();
  const item = listRowOf(manifest, row, progress);
  const sub = heroSubOf(item);
  const status = item.status;
  const ink = HERO.ink[scheme];
  const isLight = scheme === 'light';
  const a11yLabel = [item.title, sub, status.text].filter(Boolean).join(', ').replace(/ · /g, ', ');

  return (
    <View
      style={{
        marginTop: HERO.marginTop,
        marginHorizontal: HERO.marginX,
        marginBottom: HERO.marginBottom,
        borderRadius: HERO.radius,
        backgroundColor: ink,
        ...(isLight
          ? {
              shadowColor: STAGE.shadow.light.color,
              shadowOffset: { width: 0, height: HERO_SHADOW.offsetY },
              shadowRadius: HERO_SHADOW.radius,
              shadowOpacity: HERO_SHADOW.opacity,
            }
          : null),
      }}
    >
      <View
        style={{
          borderRadius: HERO.radius,
          backgroundColor: ink,
          overflow: 'hidden',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={a11yLabel}
          accessibilityHint="정리 보기"
          onPress={() => router.push({ pathname: '/record-done', params: { id: manifest.id } })}
          style={({ pressed }) => ({
            paddingHorizontal: HERO.pad.x,
            paddingTop: HERO.pad.y,
            paddingBottom: status.canRetry ? 0 : HERO.pad.y,
            opacity: pressed ? HERO_PRESSED_OPACITY : 1,
          })}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: HERO.gap }}>
            <CourseTile course={item.course} size={HERO.tile} onStage />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                variant="bodyStrong"
                plain
                numberOfLines={1}
                ellipsizeMode="tail"
                style={{
                  fontSize: HERO.title.size,
                  lineHeight: HERO.title.leading,
                  fontWeight: HERO.title.weight,
                  color: HERO.title.color,
                }}
              >
                {item.title}
              </Text>
              {sub ? (
                <Text
                  variant="meta"
                  plain
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  style={{
                    fontSize: HERO.sub.size,
                    lineHeight: HERO.sub.leading,
                    color: HERO.sub.color,
                    marginTop: HERO.sub.marginTop,
                  }}
                >
                  {sub}
                </Text>
              ) : null}
            </View>
            <Icon name="chevron-right" size={HERO.chev.size} color={HERO.chev.color} />
          </View>

          <HeroWave manifest={manifest} />

          <HeroStatus status={status} />
        </Pressable>

        {status.canRetry ? (
          <View
            style={{
              paddingHorizontal: HERO.pad.x,
              paddingTop: ROW.retry.marginTop,
              paddingBottom: HERO.pad.y,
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
                backgroundColor: STAGE.chips.bg,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? HERO_PRESSED_OPACITY : 1,
              })}
            >
              <Text
                variant="sectionLabel"
                style={{
                  fontSize: ROW.retry.size,
                  fontWeight: ROW.retry.weight,
                  color: HERO.title.color,
                }}
              >
                {RETRY_LABEL}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {!isLight ? (
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: HERO.radius,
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

function HeroWave({ manifest }: { manifest: Manifest }) {
  const { width: windowWidth } = useWindowDimensions();
  const waveWidth = Math.max(0, windowWidth - HERO.marginX * 2 - HERO.pad.x * 2);
  const barCount = Math.floor((waveWidth + HERO.wave.step - HERO.wave.bar) / HERO.wave.step);
  const bars = overviewBars(manifest.levels, barCount);

  if (!bars || bars.length === 0) return null;

  const availH = HERO.wave.h - HERO.wave.top;
  const maxAmp = Math.max(HERO_WAVE_MIN_BAR, availH - HERO_WAVE_PAD);
  const centerY = HERO.wave.top + availH / 2;
  const barRadius = HERO.wave.bar / 2;

  const durationMs = totalMs(manifest);
  const marks = Array.isArray(manifest.marks) ? manifest.marks : [];
  const flagW = STAGE.wave.pin.w;
  const flagH = STAGE.wave.pin.h;
  const flagY = (HERO.wave.top - flagH) / 2;
  const maxPinX = Math.max(HERO_PIN_STROKE / 2, waveWidth - flagW);
  const pins =
    durationMs > 0
      ? marks.map((k) => {
          const ratio = Math.min(1, Math.max(0, displayMs(manifest, k) / durationMs));
          return Math.min(maxPinX, Math.max(HERO_PIN_STROKE / 2, ratio * waveWidth));
        })
      : [];

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        marginTop: HERO.wave.marginTop,
        width: waveWidth,
        height: HERO.wave.h,
      }}
    >
      <Svg width={waveWidth} height={HERO.wave.h} accessibilityElementsHidden>
        {bars.map((v, i) => {
          if (v === null) return null;
          const h = Math.max(HERO_WAVE_MIN_BAR, v * maxAmp);
          return (
            <Rect
              key={`bar-${i}`}
              x={i * HERO.wave.step}
              y={centerY - h / 2}
              width={HERO.wave.bar}
              height={h}
              rx={barRadius}
              ry={barRadius}
              fill={HERO.wave.fill}
            />
          );
        })}
        {pins.map((pinX, i) => (
          <Line
            key={`pin-line-${i}`}
            x1={pinX}
            y1={flagY}
            x2={pinX}
            y2={HERO.wave.h}
            stroke={HERO.wave.pin}
            strokeOpacity={HERO.wave.pinLineOpacity}
            strokeWidth={HERO_PIN_STROKE}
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

function HeroStatus({ status }: { status: ReturnType<typeof listRowOf>['status'] }) {
  if (status.kind === 'progress') {
    return (
      <View
        style={{
          marginTop: HERO.status.marginTop,
          flexDirection: 'row',
          alignItems: 'center',
          gap: HERO.status.gap,
        }}
      >
        <Text
          variant="tag"
          plain
          style={{
            fontSize: HERO.status.size,
            lineHeight: HERO.status.leading,
            fontWeight: HERO.status.weight,
            color: HERO.status.color,
          }}
        >
          {status.text}
        </Text>
        {status.percent !== null ? (
          <View
            accessibilityElementsHidden
            style={{
              flex: 1,
              height: HERO.status.barH,
              borderRadius: HERO.status.barH / 2,
              backgroundColor: HERO.status.barBg,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${status.percent}%`,
                height: '100%',
                borderRadius: HERO.status.barH / 2,
                backgroundColor: HERO.status.barFill,
              }}
            />
          </View>
        ) : null}
      </View>
    );
  }

  if (status.kind === 'done') {
    return (
      <View
        style={{
          marginTop: HERO.status.marginTop,
          flexDirection: 'row',
          alignItems: 'center',
          gap: ROW.status.gap,
        }}
      >
        <Icon
          name="check"
          size={HERO_STATUS_ICON}
          strokeWidth={HERO_CHECK_STROKE}
          color={HERO.status.color}
        />
        <Text
          variant="tag"
          plain
          style={{
            fontSize: HERO.status.size,
            lineHeight: HERO.status.leading,
            fontWeight: HERO.status.weight,
            color: HERO.status.color,
          }}
        >
          {status.text}
        </Text>
      </View>
    );
  }

  return (
    <View
      style={{
        marginTop: HERO.status.marginTop,
        flexDirection: 'row',
        alignItems: 'center',
        gap: ROW.status.gap,
      }}
    >
      <Icon name="alert" size={HERO_STATUS_ICON} color={HERO.status.errColor} />
      <Text
        variant="tag"
        plain
        style={{
          flex: 1,
          fontSize: HERO.status.size,
          lineHeight: HERO.status.leading,
          fontWeight: HERO.status.weight,
          color: HERO.status.errColor,
        }}
      >
        {status.text}
      </Text>
    </View>
  );
}

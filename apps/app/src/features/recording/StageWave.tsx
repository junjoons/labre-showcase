import { useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useReduceMotion } from '../../theme';
import { LEVEL_SAMPLE_MS, LEVEL_SAMPLE_MS_REDUCED } from './recordingController';
import { liveWave, wavePins } from './recordingStage';
import { STAGE } from './recordingTokens';
import { useLiveLevels } from './useLiveLevels';

const PIN_LINE_STROKE = 1;

export interface StageWaveProps {
  live: boolean;
  marksMs: readonly number[];
  elapsedMs: number;
  /** 무대가 낮은 작은 화면에서 줄인 파형 높이·위 간격. 없으면 시안 치수. */
  height?: number;
  marginTop?: number;
}

/**
 * 녹음 중 검은 무대의 실시간 파형(D-561, 시안 B+).
 * useLiveLevels만 구독해 0.125초마다 이 부품만 다시 그린다.
 * 소리 값이 없으면 자리를 그리지 않고 아래 내용이 위로 올라온다. 화면 낭독에서는 숨긴다.
 */
export function StageWave({ live, marksMs, elapsedMs, height, marginTop }: StageWaveProps) {
  const units = useLiveLevels();
  const { width: windowWidth } = useWindowDimensions();
  const reduceMotion = useReduceMotion();

  const waveWidth = Math.max(0, windowWidth - STAGE.inset * 2 - STAGE.pad.x * 2);
  const wave = liveWave(units, waveWidth, height);
  if (!wave) return null;

  const sampleMs = reduceMotion ? LEVEL_SAMPLE_MS_REDUCED : LEVEL_SAMPLE_MS;
  const pins = wavePins(marksMs, elapsedMs, wave.bars.length, wave.playheadX, sampleMs);

  const pastColor = live ? STAGE.wave.past : STAGE.wave.pausedPast;
  const playheadColor = live ? STAGE.wave.playhead.color : STAGE.wave.playhead.paused;
  const playheadY = STAGE.wave.top / 2;
  const flagY = (STAGE.wave.top - STAGE.wave.pin.h) / 2;
  const flagW = STAGE.wave.pin.w;
  const flagH = STAGE.wave.pin.h;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        marginTop: marginTop ?? STAGE.wave.marginTop,
        width: waveWidth,
        height: wave.height,
      }}
    >
      <Svg width={waveWidth} height={wave.height} accessibilityElementsHidden>
        {pins.map((pinX, i) => (
          <Line
            key={`pin-line-${i}`}
            x1={pinX}
            y1={flagY}
            x2={pinX}
            y2={wave.height}
            stroke={STAGE.wave.pin.line}
            strokeWidth={PIN_LINE_STROKE}
          />
        ))}
        {wave.bars.map((b, i) => (
          <Rect
            key={`bar-${i}`}
            x={b.x}
            y={wave.centerY - b.h / 2}
            width={STAGE.wave.bar}
            height={b.h}
            rx={STAGE.wave.barRadius}
            ry={STAGE.wave.barRadius}
            fill={pastColor}
          />
        ))}
        {wave.dots.map((x, i) => (
          <Circle
            key={`dot-${i}`}
            cx={x + STAGE.wave.bar / 2}
            cy={wave.centerY}
            r={STAGE.wave.dotRadius}
            fill={STAGE.wave.future}
          />
        ))}
        {pins.map((pinX, i) => (
          <Path
            key={`pin-flag-${i}`}
            d={`M ${pinX} ${flagY} L ${pinX + flagW} ${flagY + flagH / 2} L ${pinX} ${flagY + flagH} Z`}
            fill={STAGE.wave.pin.flag}
          />
        ))}
        <Line
          x1={wave.playheadX}
          y1={playheadY}
          x2={wave.playheadX}
          y2={wave.height}
          stroke={playheadColor}
          strokeWidth={STAGE.wave.playhead.stroke}
          strokeLinecap="round"
        />
        <Circle
          cx={wave.playheadX}
          cy={playheadY}
          r={STAGE.wave.playhead.headRadius}
          fill={playheadColor}
        />
      </Svg>
    </View>
  );
}

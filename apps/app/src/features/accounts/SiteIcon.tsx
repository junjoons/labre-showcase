import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { AccountSiteKey } from '../../../../../packages/shared/src/account-sites';
import { Text, useTheme } from '../../theme';
import {
  PARTS_METRICS,
  SITE_ICON_SIZES,
  siteGlyphLetter,
  siteStackSlice,
  type SiteIconSize,
} from './partsModel';

// 한양대 졸업모자 선 아이콘(24×24 격자, 굵기 2). 공용 icons.tsx에 더하지 않고 이 파일 안에 둔다.
const CAP_PATHS = [
  'M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z',
  'M22 10v6',
  'M6 12.5V16a6 3 0 0 0 12 0v-3.5',
] as const;

// 160° 선형 그라데이션 시작·끝 좌표.
const GRAD_160 = { x1: '0.33', y1: '0', x2: '0.67', y2: '1' } as const;

// 사이트 브랜드 색은 앱 코드에 묶어 외부 이미지·주소를 받지 않는다.
const SITE_BRAND = {
  hanyang: { kind: 'gradient', from: '#2563B0', to: '#0B3466', fg: '#FFFFFF' },
  naver: { kind: 'gradient', from: '#22B35E', to: '#0E8A43', fg: '#FFFFFF' },
  google: {
    kind: 'solid',
    bg: '#FFFFFF',
    fg: '#3C6FD6',
    border: 'rgba(0,0,0,0.14)',
  },
} as const;

export interface SiteIconProps {
  site: AccountSiteKey | 'custom';
  size: SiteIconSize;
  label?: string;
}

/**
 * 사이트 아이콘 칸. 값은 앱 코드에 묶고 외부 이미지·주소를 받아 그리지 않는다.
 * 화면 낭독에서는 숨기고 옆 글이 사이트 이름을 말한다.
 */
export function SiteIcon({ site, size, label }: SiteIconProps) {
  const { colors } = useTheme();
  const rawId = useId();
  const gradId = `siteGrad${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const spec = SITE_ICON_SIZES[size];
  const letter = siteGlyphLetter(site, label);

  const brand = site === 'custom' ? null : SITE_BRAND[site];
  const bgColor =
    brand?.kind === 'solid' ? brand.bg : brand?.kind === 'gradient' ? brand.from : colors.fill;
  const textColor = brand ? brand.fg : colors.fg2;
  const borderColor =
    brand?.kind === 'solid' ? brand.border : site === 'custom' ? colors.sep : undefined;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: spec.size,
        height: spec.size,
        borderRadius: spec.radius,
        backgroundColor: bgColor,
        borderWidth: borderColor ? 1 : 0,
        borderColor,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      {brand?.kind === 'gradient' ? (
        <Svg
          width={spec.size}
          height={spec.size}
          viewBox={`0 0 ${spec.size} ${spec.size}`}
          style={{ position: 'absolute', top: 0, left: 0 }}
          accessibilityElementsHidden
        >
          <Defs>
            <LinearGradient
              id={gradId}
              x1={GRAD_160.x1}
              y1={GRAD_160.y1}
              x2={GRAD_160.x2}
              y2={GRAD_160.y2}
            >
              <Stop offset="0" stopColor={brand.from} />
              <Stop offset="1" stopColor={brand.to} />
            </LinearGradient>
          </Defs>
          <Rect width={spec.size} height={spec.size} rx={spec.radius} fill={`url(#${gradId})`} />
        </Svg>
      ) : null}

      {letter === null ? (
        <Svg
          width={spec.iconSize}
          height={spec.iconSize}
          viewBox="0 0 24 24"
          fill="none"
          accessibilityElementsHidden
        >
          {CAP_PATHS.map((d) => (
            <Path
              key={d}
              d={d}
              stroke={textColor}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </Svg>
      ) : (
        <Text
          variant="tabLabel"
          style={{
            fontSize: spec.fontSize,
            lineHeight: Math.round(spec.fontSize * 1.15),
            fontWeight: '800',
            color: textColor,
            letterSpacing: 0,
            textAlign: 'center',
          }}
        >
          {letter}
        </Text>
      )}
    </View>
  );
}

export interface SiteStackProps {
  sites: readonly (AccountSiteKey | 'custom')[];
}

/** 겹쳐 쌓은 사이트 아이콘 줄(작은 26칸, 왼쪽 -7 겹침, surface 2px 테두리, 최대 4개). */
export function SiteStack({ sites }: SiteStackProps) {
  const { colors } = useTheme();
  const visible = siteStackSlice(sites);
  const border = PARTS_METRICS.siteStackBorderWidth;
  const outerRadius = SITE_ICON_SIZES.s.radius + border;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row', alignItems: 'center' }}
    >
      {visible.map((site, index) => (
        <View
          key={`${site}-${index}`}
          style={{
            marginLeft: index === 0 ? 0 : PARTS_METRICS.siteStackOverlap,
            borderWidth: border,
            borderColor: colors.surface,
            borderRadius: outerRadius,
            backgroundColor: colors.surface,
            overflow: 'hidden',
          }}
        >
          <SiteIcon site={site} size="s" />
        </View>
      ))}
    </View>
  );
}

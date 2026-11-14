import { requireNativeView, requireOptionalNativeModule } from 'expo';
import type { ComponentType } from 'react';
import type { ViewProps } from 'react-native';

/**
 * 감싼 스크롤 뷰의 iOS 26 가장자리 효과를 끈다(D-159, 뒤집힌 대화 목록이 탭 바 뒤로 지나갈 때 전체가 흐려지는 문제).
 * 이 네이티브 모듈이 없는 옛 앱(네이티브 다시 빌드 전)에서는 null이고, 대화 화면은 목록을 탭 바 위에서 끊는다.
 */
export const ScrollEdgeOff: ComponentType<ViewProps> | null =
  requireOptionalNativeModule('LabreScrollEdge') !== null
    ? requireNativeView<ViewProps>('LabreScrollEdge')
    : null;

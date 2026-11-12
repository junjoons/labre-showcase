#!/bin/bash
# D-117 시각 확인용: 동의 v1-beta, 테스트 안내, 설정의 테스트 두 줄을 보통 글자와 가장 큰 글자로 캡처한다.
# 사용: d117-shots.sh   (EXPO_PUBLIC_QA=1 EXPO_PUBLIC_TESTER=1 과 두 주소를 준 QA 빌드가 설치되고 시뮬레이터가 부팅된 뒤)
# 결과: .qa/d117-<장면>-<normal|xxxl>.jpg
. "$(dirname "$0")/lib.sh"
for size in normal xxxl; do
  if [ "$size" = normal ]; then cs=large; else cs=accessibility-extra-extra-extra-large; fi
  xcrun simctl ui "$UDID" content_size "$cs"
  for scene in consent notice settings; do
    xcrun simctl terminate "$UDID" "$BUNDLE" >/dev/null 2>&1
    case "$scene" in
      consent) args="-qaRoute /consent" ;;
      notice) args="-qaRoute /tester-notice" ;;
      settings) args="-qaRoute /settings -qaSettingsScroll 1" ;;
    esac
    xcrun simctl launch "$UDID" "$BUNDLE" -qaOnboarded 1 $args >/dev/null 2>&1
    sleep 5
    shot "$QA/raw/d117-$scene-$size.png"
    to_jpg "$QA/raw/d117-$scene-$size.png" "$QA/d117-$scene-$size.jpg"
    echo "$QA/d117-$scene-$size.jpg"
  done
done
xcrun simctl ui "$UDID" content_size large

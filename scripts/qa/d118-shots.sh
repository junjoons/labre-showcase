#!/bin/bash
# D-118 시각 확인용: 확인 시트, 체험 대화 부제, 체험 이번 주, 쉬는 중 줄을 보통 글자와 가장 큰 글자로 캡처한다.
# 사용: d118-shots.sh   (EXPO_PUBLIC_QA=1 QA 빌드가 설치되고 시뮬레이터가 부팅된 뒤)
# 결과: .qa/d118-<장면>-<normal|xxxl>.jpg  (확인 시트는 XCUITest F1c_Demo가 앱 안에서 연 뒤 이 스크립트가 캡처하지 않고, -qaRoute /onboarding/connect 뒤 좌표 탭으로 연다)
. "$(dirname "$0")/lib.sh"
for size in normal xxxl; do
  if [ "$size" = normal ]; then cs=large; else cs=accessibility-extra-extra-extra-large; fi
  xcrun simctl ui "$UDID" content_size "$cs"
  for scene in chat week rest; do
    xcrun simctl terminate "$UDID" "$BUNDLE" >/dev/null 2>&1
    case "$scene" in
      chat) args="-qaDemo 1 -qaRoute /" ;;
      week) args="-qaDemo 1 -qaRoute /week" ;;
      rest) args="-qaRest 1 -qaRoute /" ;;
    esac
    xcrun simctl launch "$UDID" "$BUNDLE" -qaOnboarded 1 $args >/dev/null 2>&1
    sleep 6
    shot "$QA/raw/d118-$scene-$size.png"
    to_jpg "$QA/raw/d118-$scene-$size.png" "$QA/d118-$scene-$size.jpg"
    echo "$QA/d118-$scene-$size.jpg"
  done
done
xcrun simctl ui "$UDID" content_size large

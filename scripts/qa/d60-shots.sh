#!/bin/bash
# D-60 시각 확인용: 알림·루틴 화면(목록·끈 행·지운 뒤 되돌리기 바)과 대화의 루틴 카드를 라이트·다크로 캡처한다.
# 사용: d60-shots.sh   (QA 빌드가 설치되고 시뮬레이터가 부팅된 뒤). 결과: .qa/d60-<장면>-<light|dark>.jpg (402x874, 기기 pt 크기)
. "$(dirname "$0")/lib.sh"
for mode in light dark; do
  xcrun simctl ui "$UDID" appearance "$mode"
  for scene in list off undo chat; do
    xcrun simctl terminate "$UDID" "$BUNDLE" >/dev/null 2>&1
    case "$scene" in
      list) args="-qaRoute /routines" ;;
      off) args="-qaRoute /routines -qaRoutineScene off" ;;
      undo) args="-qaRoute /routines -qaRoutineScene undo" ;;
      chat) args="-qaRoute / -qaChatFixture routine" ;;
    esac
    xcrun simctl launch "$UDID" "$BUNDLE" -qaOnboarded 1 $args >/dev/null 2>&1
    sleep 4
    shot "$QA/raw/d60-$scene-$mode.png"
    to_jpg "$QA/raw/d60-$scene-$mode.png" "$QA/d60-$scene-$mode.jpg"
    echo "$QA/d60-$scene-$mode.jpg"
  done
done
xcrun simctl ui "$UDID" appearance light

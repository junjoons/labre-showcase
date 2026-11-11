#!/bin/bash
# Liquid Glass 시각 확인용(D-88). 장면마다 6벌을 .qa/<접두어>-<장면>-<모드>.jpg (402x874)로 저장한다.
# 사용: lg-shots.sh <접두어> '<장면 이름>|<launch args>' ...   (QA 빌드가 설치되고 시뮬레이터가 부팅된 뒤)
# 예: lg-shots.sh lg-base 'chat|-qaRoute /' 'week|-qaRoute /week' 'sheet|-qaRoute /deadline/dl-circuit-w1 -qaSheet report'
# 모드: light, dark, contrast(simctl increase_contrast, 안 되면 -qaA11y increaseContrast), transparency(-qaA11y reduceTransparency),
#       motion(-qaA11y reduceMotion), large(simctl content_size accessibility-extra-extra-extra-large)
# 끝나면(중간 실패 포함) appearance light, increase_contrast disabled, content_size large로 되돌린다.
. "$(dirname "$0")/lib.sh"
[ $# -ge 2 ] || { echo "usage: lg-shots.sh <접두어> '<장면 이름>|<launch args>' ..."; [ "${1:-}" = "--help" ] && exit 0; exit 2; }
PREFIX="$1"; shift
restore() {
  xcrun simctl ui "$UDID" appearance light >/dev/null 2>&1
  xcrun simctl ui "$UDID" increase_contrast disabled >/dev/null 2>&1
  xcrun simctl ui "$UDID" content_size large >/dev/null 2>&1
}
trap restore EXIT
restore
# simctl ui increase_contrast 가 먹지 않는 Xcode면 -qaA11y increaseContrast 로 대신한다.
CONTRAST_SIM=1
xcrun simctl ui "$UDID" increase_contrast enabled >/dev/null 2>&1 && [ "$(xcrun simctl ui "$UDID" increase_contrast 2>/dev/null)" = "enabled" ] || CONTRAST_SIM=0
xcrun simctl ui "$UDID" increase_contrast disabled >/dev/null 2>&1
[ $CONTRAST_SIM = 0 ] && echo "NOTE: simctl increase_contrast 불가 -> -qaA11y increaseContrast 로 대체"

capture() { # <장면> <모드> <launch args>
  xcrun simctl terminate "$UDID" "$BUNDLE" >/dev/null 2>&1
  xcrun simctl launch "$UDID" "$BUNDLE" -qaOnboarded 1 $3 >/dev/null 2>&1
  sleep 4
  shot "$QA/raw/$PREFIX-$1-$2.png"
  to_jpg "$QA/raw/$PREFIX-$1-$2.png" "$QA/$PREFIX-$1-$2.jpg"
  [ -s "$QA/$PREFIX-$1-$2.jpg" ] || echo "FAIL $PREFIX-$1-$2"
}

for spec in "$@"; do
  scene="${spec%%|*}"; args="${spec#*|}"
  restore
  capture "$scene" light "$args"
  xcrun simctl ui "$UDID" appearance dark
  capture "$scene" dark "$args"
  xcrun simctl ui "$UDID" appearance light
  if [ $CONTRAST_SIM = 1 ]; then
    xcrun simctl ui "$UDID" increase_contrast enabled
    capture "$scene" contrast "$args"
    xcrun simctl ui "$UDID" increase_contrast disabled
  else
    capture "$scene" contrast "$args -qaA11y increaseContrast"
  fi
  capture "$scene" transparency "$args -qaA11y reduceTransparency"
  capture "$scene" motion "$args -qaA11y reduceMotion"
  xcrun simctl ui "$UDID" content_size accessibility-extra-extra-extra-large
  capture "$scene" large "$args"
  xcrun simctl ui "$UDID" content_size large
  echo "$scene: $(ls "$QA"/$PREFIX-"$scene"-*.jpg 2>/dev/null | wc -l | tr -d ' ')/6 -> .qa/$PREFIX-$scene-{light,dark,contrast,transparency,motion,large}.jpg"
done

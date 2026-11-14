#!/bin/bash
# D-159 대화 화면 아래쪽(입력창·탭 바)과 헤더 전후 캡처. QA 빌드(EXPO_PUBLIC_QA=1)가 설치되고 시뮬레이터가 부팅된 뒤.
# 사용: d159-shots.sh <before|after> [장면...]   장면을 빼면 전부.
# 결과: .qa/d159/<접두어>-<장면>-<light|dark>.png(원본, 읽지 말 것) + .jpg(402x874)
# 장면: bottom(긴 대화 맨 아래) scrolled(위로 600pt) focus(빈 입력창 포커스, 키보드 올림) one(한 줄) multi(세 줄)
#       measure(투명도 줄이기: 유리 대신 불투명 면이라 가장자리가 또렷해 정렬을 잰다) mfocus mone mmulti(같은 방식으로 입력창 높이)
#       approval(승인 카드가 입력창 위, 탭 바 내림) week record settings(탭 바)
. "$(dirname "$0")/lib.sh"
[ $# -ge 1 ] || { echo "usage: d159-shots.sh <before|after> [scene...]"; exit 2; }
PREFIX="$1"; shift
OUT="$QA/d159"; mkdir -p "$OUT"
SCENES="${*:-bottom scrolled focus one multi measure mfocus mone mmulti approval week record settings}"
args_of() {
  case "$1" in
    bottom) echo "-qaChatFixture scroll -qaRoute /" ;;
    scrolled) echo "-qaChatFixture scroll -qaScrollUp 600 -qaRoute /" ;;
    focus) echo "-qaChatFixture scroll -qaComposer focus -qaRoute /" ;;
    one) echo "-qaChatFixture scroll -qaComposer one -qaRoute /" ;;
    multi) echo "-qaChatFixture scroll -qaComposer multi -qaRoute /" ;;
    measure) echo "-qaChatFixture long -qaA11y reduceTransparency -qaRoute /" ;;
    mfocus) echo "-qaChatFixture long -qaComposer focus -qaA11y reduceTransparency -qaRoute /" ;;
    mone) echo "-qaChatFixture long -qaComposer one -qaA11y reduceTransparency -qaRoute /" ;;
    mmulti) echo "-qaChatFixture long -qaComposer multi -qaA11y reduceTransparency -qaRoute /" ;;
    approval) echo "-qaChatFixture approval -qaRoute /" ;;
    week) echo "-qaRoute /week" ;;
    record) echo "-qaRoute /record" ;;
    settings) echo "-qaRoute /settings" ;;
  esac
}
trap 'xcrun simctl ui "$UDID" appearance light >/dev/null 2>&1' EXIT
for scene in $SCENES; do
  for mode in light dark; do
    xcrun simctl ui "$UDID" appearance "$mode"
    xcrun simctl terminate "$UDID" "$BUNDLE" >/dev/null 2>&1
    # shellcheck disable=SC2046
    xcrun simctl launch "$UDID" "$BUNDLE" -qaOnboarded 1 $(args_of "$scene") >/dev/null 2>&1
    sleep 6
    shot "$OUT/$PREFIX-$scene-$mode.png"
    to_jpg "$OUT/$PREFIX-$scene-$mode.png" "$OUT/$PREFIX-$scene-$mode.jpg"
    [ -s "$OUT/$PREFIX-$scene-$mode.jpg" ] || echo "FAIL $PREFIX-$scene-$mode"
  done
done
echo "done: $(ls "$OUT"/"$PREFIX"-*.jpg | wc -l | tr -d ' ') jpg in .qa/d159"

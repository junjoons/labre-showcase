#!/bin/bash
# D-194 답변 말풍선 가독성 전후 캡처. QA 빌드(EXPO_PUBLIC_QA=1)가 설치되고 시뮬레이터가 부팅된 뒤.
# 사용: ui2-shots.sh <before|after> [장면...]   장면을 빼면 전부.
# 결과: .qa/ui2/<접두어>-<장면>-<light|dark>-<normal|ax5>.png(원본, 읽지 말 것) + .jpg(402x874)
#       after면 레퍼런스와 after 밝은 보통 화면을 나란히 붙인 .qa/ui2/compare.jpg 도 만든다.
# D-195: ui2-shots.sh a11y → .qa/ui2/a11y-<ax5|contrast>-<light|dark>.jpg (ui2 장면: 칩+목록 말풍선, 가장 큰 글자 / 명암 높이기)
# 장면: ui2(새 표기 마감 카드 + 짧은 말) ui2old(지금 서버 표기 '[머리]') ui2model(모델 말: 굵게·번호 목록, D-53 목록)
. "$(dirname "$0")/lib.sh"
[ $# -ge 1 ] || { echo "usage: ui2-shots.sh <before|after> [scene...]"; exit 2; }
PREFIX="$1"; shift
if [ "$PREFIX" = a11y ]; then
  OUT="$QA/ui2"; mkdir -p "$OUT"
  trap 'xcrun simctl ui "$UDID" appearance light >/dev/null 2>&1; xcrun simctl ui "$UDID" content_size large >/dev/null 2>&1' EXIT
  for cond in ax5 contrast; do
    if [ "$cond" = ax5 ]; then cs=accessibility-extra-extra-extra-large; extra=""; else cs=large; extra="-qaA11y increaseContrast"; fi
    xcrun simctl ui "$UDID" content_size "$cs"
    for mode in light dark; do
      xcrun simctl ui "$UDID" appearance "$mode"
      xcrun simctl terminate "$UDID" "$BUNDLE" >/dev/null 2>&1
      xcrun simctl launch "$UDID" "$BUNDLE" -qaOnboarded 1 -qaChatFixture ui2 -qaRoute / $extra >/dev/null 2>&1
      sleep 6
      f="$OUT/a11y-$cond-$mode"
      shot "$f.png"; to_jpg "$f.png" "$f.jpg"
      [ -s "$f.jpg" ] || echo "FAIL a11y-$cond-$mode"
    done
  done
  echo "done: $(ls "$OUT"/a11y-*.jpg | wc -l | tr -d ' ') jpg in .qa/ui2"
  exit 0
fi
OUT="$QA/ui2"; mkdir -p "$OUT"
SCENES="${*:-ui2 ui2old ui2model}"
trap 'xcrun simctl ui "$UDID" appearance light >/dev/null 2>&1; xcrun simctl ui "$UDID" content_size large >/dev/null 2>&1' EXIT
for size in normal ax5; do
  if [ "$size" = normal ]; then cs=large; else cs=accessibility-extra-extra-extra-large; fi
  xcrun simctl ui "$UDID" content_size "$cs"
  for scene in $SCENES; do
    for mode in light dark; do
      xcrun simctl ui "$UDID" appearance "$mode"
      xcrun simctl terminate "$UDID" "$BUNDLE" >/dev/null 2>&1
      xcrun simctl launch "$UDID" "$BUNDLE" -qaOnboarded 1 -qaChatFixture "$scene" -qaRoute / >/dev/null 2>&1
      sleep 6
      f="$OUT/$PREFIX-$scene-$mode-$size"
      shot "$f.png"
      to_jpg "$f.png" "$f.jpg"
      [ -s "$f.jpg" ] || echo "FAIL $PREFIX-$scene-$mode-$size"
    done
  done
done
if [ "$PREFIX" = after ] && [ -f "$QA/ref/briefing-ref-1115.png" ]; then
  sips -Z 874 -s format jpeg "$QA/ref/briefing-ref-1115.png" --out "$OUT/ref.jpg" >/dev/null 2>&1
  ffmpeg -y -loglevel error -i "$OUT/ref.jpg" -i "$OUT/after-ui2-light-normal.jpg" -i "$OUT/after-ui2old-light-normal.jpg" \
    -filter_complex "[0]scale=-2:874[a];[a][1][2]hstack=inputs=3" -q:v 4 "$OUT/compare.jpg" || echo "FAIL compare"
fi
echo "done: $(ls "$OUT"/"$PREFIX"-*.jpg | wc -l | tr -d ' ') jpg in .qa/ui2"

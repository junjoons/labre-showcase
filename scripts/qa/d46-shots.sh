#!/bin/bash
# D-46 시각 확인용: 실학생 모양 픽스처(-qaRealStudent 1)로 / /week /settings /briefing 을 라이트·다크로 캡처한다.
# 사용: d46-shots.sh   (QA 빌드가 설치되고 시뮬레이터가 부팅된 뒤). 결과: .qa/d46-<화면>-<light|dark>.jpg (402x874)
. "$(dirname "$0")/lib.sh"
for mode in light dark; do
  xcrun simctl ui "$UDID" appearance "$mode"
  for r in root week settings briefing; do
    case "$r" in root) route="/" ;; *) route="/$r" ;; esac
    xcrun simctl terminate "$UDID" "$BUNDLE" >/dev/null 2>&1
    xcrun simctl launch "$UDID" "$BUNDLE" -qaRealStudent 1 -qaOnboarded 1 -qaRoute "$route" -qaChatFixture order >/dev/null 2>&1
    sleep 4
    shot "$QA/raw/d46-$r-$mode.png"
    to_jpg "$QA/raw/d46-$r-$mode.png" "$QA/d46-$r-$mode.jpg"
    echo "$QA/d46-$r-$mode.jpg"
  done
done
xcrun simctl ui "$UDID" appearance light

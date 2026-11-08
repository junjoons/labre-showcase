#!/bin/bash
# D-47 움직임 녹화: 장면(send|reply|card)을 simctl recordVideo로 찍고 ffmpeg로 393pt 폭 프레임을 뽑는다.
# 사용: d47-motion.sh <send|reply|card> [light|dark]   (QA 빌드 설치·시뮬레이터 부팅 뒤)
# 결과: .qa/d47-<장면>.mov, .qa/d47-<장면>-f%03d.png (15fps 전체 프레임, 393폭)
. "$(dirname "$0")/lib.sh"
SCENE="${1:?scene}"; MODE="${2:-light}"
xcrun simctl ui "$UDID" appearance "$MODE"
xcrun simctl terminate "$UDID" "$BUNDLE" >/dev/null 2>&1
MOV="$QA/d47-$SCENE-$MODE.mov"; rm -f "$MOV"
xcrun simctl io "$UDID" recordVideo --codec h264 --force "$MOV" >"$QA/d47-rec.log" 2>&1 &
REC=$!
sleep 1.5
xcrun simctl launch "$UDID" "$BUNDLE" -qaRealStudent 1 -qaOnboarded 1 -qaRoute / -qaChatFixture long -qaChatScene "$SCENE" -qaComposer focus >/dev/null 2>&1
sleep 11
kill -INT "$REC"; wait "$REC" 2>/dev/null
rm -f "$QA"/d47-"$SCENE"-"$MODE"-f*.png
ffmpeg -loglevel error -y -i "$MOV" -vf "fps=15,scale=393:-1" "$QA/d47-$SCENE-$MODE-f%03d.png"
ls "$QA"/d47-"$SCENE"-"$MODE"-f*.png | wc -l

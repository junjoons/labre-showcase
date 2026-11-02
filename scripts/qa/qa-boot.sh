#!/bin/bash
# 사용: qa-boot.sh   부팅(120초 한도), 라이트 고정, 상태바 9:41, 권한 부여.
. "$(dirname "$0")/lib.sh"
[ "${1:-}" = "--help" ] && { echo "usage: qa-boot.sh  (env QA_UDID 로 기기 변경)"; exit 0; }
xcrun simctl boot "$UDID" >/dev/null 2>&1
run_to 120 xcrun simctl bootstatus "$UDID" -b >"$QA/boot.log" 2>&1 || die "부팅 120초 초과 또는 실패(.qa/boot.log)"
xcrun simctl ui "$UDID" appearance light
xcrun simctl status_bar "$UDID" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3
for p in notifications microphone; do
  xcrun simctl privacy "$UDID" grant "$p" "$BUNDLE" >/dev/null 2>&1
done
ios=$(xcrun simctl list devices booted | grep -m1 -B20 "$UDID" | grep -m1 -- '^-- iOS' | tr -d '-' | xargs)
echo "READY $UDID ${ios:-iOS}"

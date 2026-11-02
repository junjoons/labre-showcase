#!/bin/bash
# 사용: qa-build.sh [--clean]
# Release + EXPO_PUBLIC_QA=1 빌드(Metro 불필요). 오래 걸리므로 run_in_background 전제.
# 진행 출력은 .qa/build.log 로만 가고, stdout 에는 끝에 요약만 쓴다.
. "$(dirname "$0")/lib.sh"
[ "${1:-}" = "--help" ] && { echo "usage: qa-build.sh [--clean]  (EXPO_PUBLIC_QA=1 expo run:ios --configuration Release --no-bundler, log .qa/build.log)"; exit 0; }
EXTRA=""; [ "${1:-}" = "--clean" ] && EXTRA="--no-build-cache"
cd "$APP" || die "apps/app 없음"
start=$(date +%s)
EXPO_PUBLIC_QA=1 npx expo run:ios --configuration Release --no-bundler --device "$UDID" $EXTRA >"$QA/build.log" 2>&1
rc=$?
secs=$(( $(date +%s) - start ))
# 끝의 osascript 창 활성화 실패(activateWindowAsync)는 무시: 빌드 성공 + 앱 설치가 확인되면 ok.
if [ $rc -ne 0 ] && grep -q "Build Succeeded" "$QA/build.log" && grep -q "activateWindowAsync" "$QA/build.log" \
   && xcrun simctl get_app_container "$UDID" "$BUNDLE" >/dev/null 2>&1; then
  rc=0
fi
if [ $rc -eq 0 ]; then
  echo "BUILD ok exit=0 secs=$secs"
else
  echo "BUILD fail exit=$rc secs=$secs"
  cat "$QA/build.log" "$APP/.expo/xcodebuild.log" 2>/dev/null \
    | grep -E "error:|\[!\]|ld: |fatal" \
    | sed -E 's#(/[^ :]+)+/([^/ :]+:[0-9]+)(:[0-9]+)?:#\2:#' \
    | sort -u | cut -c1-200 | head -20
fi
exit $rc

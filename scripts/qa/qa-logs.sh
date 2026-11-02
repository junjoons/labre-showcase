#!/bin/bash
# 사용: qa-logs.sh [--since 2m]   앱 프로세스의 오류만 중복 제거해 20줄. 크래시면 최신 Labre 리포트 이름만.
. "$(dirname "$0")/lib.sh"
[ "${1:-}" = "--help" ] && { echo "usage: qa-logs.sh [--since 2m]"; exit 0; }
SINCE=2m; [ "${1:-}" = "--since" ] && SINCE="${2:-2m}"
run_to 30 xcrun simctl spawn "$UDID" log show --last "$SINCE" --style compact \
    --predicate 'process == "Labre" AND (messageType == error OR messageType == fault)' 2>/dev/null \
  | cut -c1-200 | sed -E 's/^[0-9-]+ [0-9:.+]+ +//' | sort -u | head -20
if ! app_alive; then
  r=$(ls -t "$HOME"/Library/Logs/DiagnosticReports/Labre* 2>/dev/null | head -1)
  echo "CRASH report: $(basename "${r:-없음}")"
fi

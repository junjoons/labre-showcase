# 공통 함수. 각 스크립트가 source 한다. bash 3.2 호환.
# 원본 PNG는 .qa/raw/ (읽지 말 것), 읽어도 되는 JPEG만 .qa/view/.
QA_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
QA="$QA_ROOT/.qa"
APP="$QA_ROOT/apps/app"
UDID="${QA_UDID:-<가림:uuid-10>}"
BUNDLE="app.labre.app"
mkdir -p "$QA/raw" "$QA/view" "$QA/ax"

die() { echo "ERROR: $*" >&2; exit 1; }
now_ms() { python3 -c 'import time;print(int(time.time()*1000))'; }

# OCR 바이너리(없으면 한 번 컴파일). 경로를 출력.
ocr_bin() {
  local b="$QA/bin/ocr"
  if [ ! -x "$b" ] || [ "$QA_ROOT/scripts/qa/ocr.swift" -nt "$b" ]; then
    mkdir -p "$QA/bin"; swiftc -O "$QA_ROOT/scripts/qa/ocr.swift" -o "$b" >"$QA/ocr-build.log" 2>&1 || die "ocr 컴파일 실패(.qa/ocr-build.log)"
  fi
  echo "$b"
}

# app_alive : 앱 프로세스가 떠 있으면 0
app_alive() { xcrun simctl spawn "$UDID" launchctl list 2>/dev/null | grep -q "UIKitApplication:$BUNDLE"; }

# run_to SECS cmd... : macOS 에는 timeout 이 없어 직접 구현
run_to() {
  local s="$1"; shift
  "$@" & local p=$!
  ( sleep "$s"; kill "$p" 2>/dev/null ) & local w=$!
  wait "$p" 2>/dev/null; local rc=$?
  kill "$w" 2>/dev/null; wait "$w" 2>/dev/null
  return $rc
}

# shot OUT.png : 원본 PNG 캡처
shot() { xcrun simctl io "$UDID" screenshot --type=png "$1" >/dev/null 2>&1; }

# to_jpg IN.png OUT.jpg : 402x874 JPEG q70
to_jpg() { sips -z 874 402 -s format jpeg -s formatOptions 70 "$1" --out "$2" >/dev/null 2>&1; }

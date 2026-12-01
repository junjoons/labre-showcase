#!/bin/bash
# 사용: qa-sweep.sh routes.txt   (# 로 시작하는 줄은 건너뜀)
# 한 줄은 `<경로> [launch arg ...]`. 뒤의 arg는 장면용으로 그대로 붙이고(D-257), 파일 이름은 `<경로슬러그>--<arg슬러그>`.
# QA 빌드(EXPO_PUBLIC_QA=1) 전제. 라우트마다 terminate -> launch -qaRoute -qaOnboarded 1 -> 화면 안정까지 대기(최대 5초)
# -> .qa/raw PNG -> .qa/view 402x874 JPEG -> OCR(.qa/ax). 마지막에 OCR 글자 수로 BLANK 판정.
# 출력 TSV: NN route status(OK|BLANK|CRASH|TIMEOUT|ANIMATED|ALERT) chars jpg_kb
. "$(dirname "$0")/lib.sh"
[ "${1:-}" = "--help" ] && { echo "usage: qa-sweep.sh routes.txt  (QA 빌드가 설치된 상태)"; exit 0; }
LIST="${1:-$(dirname "$0")/routes.txt}"
[ -f "$LIST" ] || die "routes 파일 없음: $LIST"
OCR=$(ocr_bin)
rows="$QA/sweep.rows"; : >"$rows"
# /vault 전에 한 번만 시뮬레이터 Face ID 등록을 시도한다(Apple 도구만). 실패하면 routes.txt에 수동 확인 표시.
enrolled=""
enroll_biometric() {
  [ -n "$enrolled" ] && return; enrolled=1
  local f=0
  for e in com.apple.BiometricKit.enrollmentChanged:1 com.apple.BiometricKit_Sim.pearl.match; do
    k=${e%%:*}
    if [ "$k" = "$e" ]; then xcrun simctl spawn "$UDID" notifyutil -p "$k" >/dev/null 2>&1 || f=1
    else xcrun simctl spawn "$UDID" notifyutil -s "$k" 1 >/dev/null 2>&1 && xcrun simctl spawn "$UDID" notifyutil -p "$k" >/dev/null 2>&1 || f=1; fi
  done
  if [ $f = 1 ] && ! grep -q "수동 확인" "$LIST"; then
    echo "# /vault: 생체 인증 등록 실패 - 수동 확인 항목(시뮬레이터 Features > Face ID > Enrolled 후 확인)" >>"$LIST"
  fi
}
n=0
# 슬러그 규칙은 qa-ax-check.mjs의 slugOf와 같아야 한다.
slug_of() {
  local s; s=$(echo "$1" | sed 's#^/##; s#/#_#g'); s=${s:-root}
  [ -n "$2" ] && s="$s--$(echo "$2" | sed -E 's/^[[:space:]]*-+//; s/[^A-Za-z0-9]+/-/g; s/-+$//')"
  echo "$s"
}
while read -r route extra; do
  case "$route" in ''|'#'*) continue;; esac
  n=$((n + 1)); nn=$(printf '%02d' "$n"); slug=$(slug_of "$route" "$extra")
  png="$QA/raw/$nn-$slug.png"
  [ "$route" = /vault ] && enroll_biometric
  xcrun simctl terminate "$UDID" "$BUNDLE" >/dev/null 2>&1
  # shellcheck disable=SC2086 # extra는 공백으로 나뉜 launch arg들이다
  xcrun simctl launch "$UDID" "$BUNDLE" -qaRoute "$route" -qaOnboarded 1 $extra >/dev/null 2>&1
  last=""; status=TIMEOUT
  for i in $(seq 1 10); do
    sleep 0.5; shot "$png"
    h=$(md5 -q "$png" 2>/dev/null)
    if [ -n "$h" ] && [ "$h" = "$last" ]; then status=OK; break; fi
    last="$h"
  done
  app_alive || status=CRASH
  to_jpg "$png" "$QA/view/$nn-$slug.jpg"
  kb=$(( $(stat -f%z "$QA/view/$nn-$slug.jpg" 2>/dev/null || echo 0) / 1024 ))
  printf '%s\t%s\t%s\t%s\t%s\n' "$nn" "$route${extra:+ $extra}" "$status" "$kb" "$slug" >>"$rows"
done <"$LIST"
"$OCR" "$QA"/raw/[0-9][0-9]-*.png
printf 'NN\troute\tstatus\tchars\tjpg_kb\n'
while IFS="$(printf '\t')" read -r nn route status kb slug; do
  chars=$(tr -d '[:space:]' <"$QA/ax/$nn-$slug.txt" 2>/dev/null | wc -m | tr -d ' ')
  [ "$status" = OK ] && [ "${chars:-0}" -lt 5 ] && status=BLANK
  [ "$status" = TIMEOUT ] && [ "${chars:-0}" -ge 20 ] && status=ANIMATED
  grep -qE "열겠습니까|Open in|Allow .* to|허용하시겠습니까" "$QA/ax/$nn-$slug.txt" 2>/dev/null && status=ALERT
  printf '%s\t%s\t%s\t%s\t%s\n' "$nn" "$route" "$status" "${chars:-0}" "$kb"
done <"$rows"

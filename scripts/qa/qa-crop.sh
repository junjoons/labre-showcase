#!/bin/bash
# 사용: qa-crop.sh png x y w h [scale]   원본 PNG(.qa/raw)에서 영역을 잘라 .qa/view/ 에 JPEG 로 저장.
# scale 은 가로폭 대비 비율(기본 0.5). 출력: 경로와 환산 토큰(~w*h/750).
. "$(dirname "$0")/lib.sh"
[ "${1:-}" = "--help" ] || [ $# -lt 5 ] && { echo "usage: qa-crop.sh png x y w h [scale]"; [ "${1:-}" = "--help" ] && exit 0; exit 2; }
src="$1"; x="$2"; y="$3"; w="$4"; h="$5"; sc="${6:-0.5}"
[ -f "$src" ] || src="$QA/raw/$1"
[ -f "$src" ] || die "PNG 없음: $1"
out="$QA/view/crop-$(basename "${1%.png}")-${x}_${y}.jpg"
tw=$(python3 -c "print(int($w*$sc))"); th=$(python3 -c "print(int($h*$sc))")
sips -c "$h" "$w" --cropOffset "$y" "$x" "$src" --out "$QA/tmp-crop.png" >/dev/null 2>&1 || die "sips crop 실패"
sips -z "$th" "$tw" -s format jpeg -s formatOptions 70 "$QA/tmp-crop.png" --out "$out" >/dev/null 2>&1 || die "sips resize 실패"
rm -f "$QA/tmp-crop.png"
echo "$out ${tw}x${th} ~$(( tw * th / 750 )) tokens"

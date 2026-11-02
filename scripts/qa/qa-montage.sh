#!/bin/bash
# 사용: qa-montage.sh [--per 8]   .qa/view/NN-*.jpg 를 4x2 몽타주(.qa/view/montage-N.jpg, 1608x1748)로 묶는다.
# 출력: 몽타주 경로와 번호->라우트 대응(칸 순서는 왼쪽 위부터 가로 우선).
. "$(dirname "$0")/lib.sh"
[ "${1:-}" = "--help" ] && { echo "usage: qa-montage.sh [--per 8]"; exit 0; }
PER=8; [ "${1:-}" = "--per" ] && PER="${2:-8}"
set -- $(ls "$QA/view"/[0-9][0-9]-*.jpg 2>/dev/null)
[ $# -gt 0 ] || die ".qa/view 에 순회 결과 없음"
m=0
while [ $# -gt 0 ]; do
  m=$((m + 1)); args=""; layout=""; k=0; list=""
  while [ $k -lt "$PER" ] && [ $# -gt 0 ]; do
    args="$args -i $1"
    x=$(( (k % 4) * 402 )); y=$(( (k / 4) * 874 ))
    layout="${layout}${layout:+|}${x}_${y}"
    b=$(basename "$1" .jpg); list="$list ${b%%-*}=${b#*-}"
    shift; k=$((k + 1))
  done
  out="$QA/view/montage-$m.jpg"
  if [ $k -eq 1 ]; then cp "${args# -i }" "$out"
  else ffmpeg -y -loglevel error $args -filter_complex "xstack=inputs=$k:layout=$layout:fill=black" -q:v 4 "$out" || die "ffmpeg 실패"
  fi
  echo "$out :$list"
done

#!/bin/bash
# D-46 번들 검사: 일반 번들(QA 아님)을 (1) 가짜 데이터 환경값을 넣어, (2) 환경값 없이 만들고 QA 흔적을 센다.
# 가짜 값만 쓴다(.env.local 안 읽음). 사용: d46-bundle-check.sh
. "$(dirname "$0")/lib.sh"
cd "$APP" || die "apps/app 없음"
b64() { printf '%s' "$1" | base64 | tr '+/' '-_' | tr -d '='; }
ANON="$(b64 '{"alg":"HS256"}').$(b64 '{"role":"anon"}').sig"
count() { grep -rc "$1" dist 2>/dev/null | awk -F: '{s+=$NF} END {print s+0}'; }

rm -rf dist
env -u EXPO_PUBLIC_QA EXPO_PUBLIC_DATA_PROVIDER=supabase EXPO_PUBLIC_SUPABASE_URL=https://<가림:supabase-주소> \
  EXPO_PUBLIC_SUPABASE_ANON_KEY="$ANON" corepack pnpm --filter @labre/app bundle >"$QA/d46-bundle-env.log" 2>&1 || die "값 있는 번들 실패(.qa/d46-bundle-env.log)"
echo "with-env: qaRoute=$(count qaRoute) qaRealStudent=$(count qaRealStudent) qaConfigError=$(count qaConfigError) errorScreen=$(count '데이터 연결 정보가 없는 빌드예요')"

rm -rf dist
env -u EXPO_PUBLIC_QA -u EXPO_PUBLIC_DATA_PROVIDER -u EXPO_PUBLIC_SUPABASE_URL -u EXPO_PUBLIC_SUPABASE_ANON_KEY \
  corepack pnpm --filter @labre/app bundle >"$QA/d46-bundle-noenv.log" 2>&1
echo "no-env: exit=$? qaRoute=$(count qaRoute) qaRealStudent=$(count qaRealStudent) qaConfigError=$(count qaConfigError) errorScreen=$(count '데이터 연결 정보가 없는 빌드예요')"

#!/bin/bash
# TestFlight 빌드: prebuild -> pod install -> archive -> export -> 내보낸 앱 검사. 업로드는 허락 플래그 뒤에만.
# 사용: scripts/release/testflight-build.sh [--build N] [--check-only] [--skip-git-check] [--upload]
#   --check-only      환경 검사만 하고 끝낸다
#   --skip-git-check  깨끗한 트리·beta-* 태그 검사를 건너뛴다(리허설 전용, --upload와 같이 못 쓴다)
#   --upload          LABRE_RELEASE_UPLOAD_OK=1일 때만 App Store Connect로 올린다
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
APP="$ROOT/apps/app"
IOS="$APP/ios"
BUILD="$(date +%Y%m%d%H%M)"
CHECK_ONLY=0; SKIP_GIT=0; UPLOAD=0
while [ $# -gt 0 ]; do
  case "$1" in
    --build) BUILD="[금액 가림]"; shift ;;
    --check-only) CHECK_ONLY=1 ;;
    --skip-git-check) SKIP_GIT=1 ;;
    --upload) UPLOAD=1 ;;
    *) echo "알 수 없는 인자: [금액 가림]" >&2; exit 2 ;;
  esac
  shift
done
if [ "$UPLOAD" = 1 ] && [ "$SKIP_GIT" = 1 ]; then echo "--upload는 --skip-git-check와 같이 못 쓴다" >&2; exit 2; fi

if [ "$SKIP_GIT" = 0 ] && [ "$CHECK_ONLY" = 0 ]; then
  if [ -n "$(git -C "$ROOT" status --porcelain)" ]; then echo "작업 트리가 깨끗하지 않다" >&2; exit 1; fi
  if ! git -C "$ROOT" tag --points-at HEAD | grep -q '^beta-'; then echo "HEAD에 beta-* 태그가 없다" >&2; exit 1; fi
fi

node "$ROOT/scripts/release/checks.mjs" env
[ "$CHECK_ONLY" = 1 ] && exit 0

VERSION="$(node -p "require('$APP/app.json').expo.version")"
TEAM="$(node -p "require('$APP/app.json').expo.ios.appleTeamId")"
OUT="$ROOT/.qa/release/$BUILD"
rm -rf "$OUT"; mkdir -p "$OUT"
PB=/usr/libexec/PlistBuddy
INFO="$IOS/Labre/Info.plist"
ENT="$IOS/Labre/Labre.entitlements"

echo "== prebuild (version $VERSION, build $BUILD)"
(cd "$APP" && npx expo prebuild --platform ios --no-install >/dev/null)
cp "$INFO" "$OUT/Info.plist.dev"; cp "$ENT" "$OUT/Labre.entitlements.dev"
# 개발 설정(app.json)은 그대로 두고, 이번 빌드의 산출물만 운영용으로 맞춘다. 끝나면 되돌린다.
restore() { cp "$OUT/Info.plist.dev" "$INFO"; cp "$OUT/Labre.entitlements.dev" "$ENT"; }
trap restore EXIT
$PB -c "Set :aps-environment production" "$ENT"
$PB -c "Set :CFBundleShortVersionString $VERSION" "$INFO"
$PB -c "Set :CFBundleVersion $BUILD" "$INFO"
$PB -c "Delete :NSLocalNetworkUsageDescription" "$INFO" 2>/dev/null || true
$PB -c "Delete :NSBonjourServices" "$INFO" 2>/dev/null || true

echo "== pod install"
(cd "$IOS" && pod install >/dev/null)

echo "== archive"
(cd "$IOS" && env -u EXPO_PUBLIC_QA xcodebuild archive -workspace Labre.xcworkspace -scheme Labre -configuration Release \
  -destination 'generic/platform=iOS' -archivePath "$OUT/Labre.xcarchive" -allowProvisioningUpdates \
  DEVELOPMENT_TEAM="$TEAM" MARKETING_VERSION="$VERSION" CURRENT_PROJECT_VERSION="$BUILD" \
  SWIFT_ENABLE_EXPLICIT_MODULES=NO -quiet)

export_with() { # $1=destination
  cat > "$OUT/ExportOptions.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>method</key><string>app-store-connect</string>
<key>destination</key><string>$1</string>
<key>signingStyle</key><string>automatic</string>
<key>teamID</key><string>$TEAM</string>
</dict></plist>
PLIST
  xcodebuild -exportArchive -archivePath "$OUT/Labre.xcarchive" -exportPath "$OUT/export-$1" \
    -exportOptionsPlist "$OUT/ExportOptions.plist" -allowProvisioningUpdates
}

echo "== export"
export_with export

echo "== 내보낸 앱 검사"
rm -rf "$OUT/ipa"; mkdir -p "$OUT/ipa"
unzip -q "$OUT/export-export/Labre.ipa" -d "$OUT/ipa"
APPDIR="$OUT/ipa/Payload/Labre.app"
codesign -d --entitlements :- "$APPDIR" > "$OUT/entitlements.xml" 2>/dev/null
plutil -convert xml1 -o "$OUT/info.xml" "$APPDIR/Info.plist"
node "$ROOT/scripts/release/checks.mjs" app "$APPDIR" "$OUT/info.xml" "$OUT/entitlements.xml" "$VERSION" "$BUILD"

if [ "$UPLOAD" = 1 ]; then
  if [ "${LABRE_RELEASE_UPLOAD_OK:-}" != 1 ]; then echo "업로드는 LABRE_RELEASE_UPLOAD_OK=1일 때만 한다(사용자 허락 뒤)" >&2; exit 1; fi
  echo "== upload"
  export_with upload
fi
echo "완료: $OUT/export-export/Labre.ipa (빌드 $BUILD)"

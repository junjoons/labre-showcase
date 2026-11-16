#!/bin/bash
# 사용: qa-flows.sh [-only F3_Cards ...]   (QA 빌드가 시뮬레이터에 한 번 설치된 뒤. 빌드는 하지 않는다)
# 앱을 지우고 다시 설치(온보딩 초기 상태) -> Face ID 등록·매치 루프 -> xcodebuild test(XCUITest, 외부 패키지 없음)
# 흐름 목록은 apps/app/qa-uitests/QAUITests/*.swift의 클래스(F2d_AnswerA11y = D-195 답변 말풍선 링크·칩·글머리 접근성).
# 출력: 흐름별 "PASS|FAIL|SKIP 이름 실패단계" (20줄 이내) + 실패 캡처 경로(.qa/view/, 402폭 JPEG). 전체는 .qa/flows.log
. "$(dirname "$0")/lib.sh"
PROJ="$APP/qa-uitests/QAUITests.xcodeproj"
LOG="$QA/flows.log"; RES="$QA/flows.xcresult"; DD="$QA/dd"; SHOTS="$QA/flow-shots"
ONLY=()
while [ $# -gt 0 ]; do case "$1" in -only) ONLY+=("-only-testing:QAUITests/$2"); shift 2;; *) shift;; esac; done

# 1) 삭제 시트 최종 문구를 DECISIONS "데이터 삭제" 절에서 뽑는다(테스트가 화면 문구와 비교).
LINE=$(grep -m1 'O-03 최종 문구' "$QA_ROOT/docs/DECISIONS.md") || die "DECISIONS에 O-03 최종 문구 없음"
export TEST_RUNNER_QA_ERASE_TITLE=$(echo "$LINE" | sed -E 's/.*문구: "([^"]*)" \/ ".*/\1/')
export TEST_RUNNER_QA_ERASE_BODY=$(echo "$LINE" | sed -E 's/.*문구: "[^"]*" \/ "(.*)"[[:space:]]*$/\1/')
[ -n "$TEST_RUNNER_QA_ERASE_BODY" ] || die "삭제 문구 추출 실패"

# 2) 앱 지우고 다시 설치. 경로는 build.log의 Installing 줄.
APPPATH=$(grep -E '^› Installing /' "$QA/build.log" | tail -1 | sed 's/^› Installing //')
[ -d "$APPPATH" ] || die "설치할 앱 없음: $APPPATH (qa-build.sh 먼저)"
xcrun simctl terminate "$UDID" "$BUNDLE" >/dev/null 2>&1
xcrun simctl uninstall "$UDID" "$BUNDLE" >/dev/null 2>&1
xcrun simctl install "$UDID" "$APPPATH" || die "앱 설치 실패"

# 3) Face ID: 등록하고, 테스트 동안 1초마다 match를 보낸다(프롬프트가 없을 때는 무해).
xcrun simctl spawn "$UDID" notifyutil -s com.apple.BiometricKit.enrollmentChanged 1 >/dev/null 2>&1
xcrun simctl spawn "$UDID" notifyutil -p com.apple.BiometricKit.enrollmentChanged >/dev/null 2>&1
( while true; do xcrun simctl spawn "$UDID" notifyutil -p com.apple.BiometricKit_Sim.pearl.match >/dev/null 2>&1; sleep 1; done ) &
MATCHER=$!
trap '{ kill $MATCHER; wait $MATCHER; } 2>/dev/null' EXIT

# 4) 실행
rm -rf "$RES" "$SHOTS"
xcodebuild test -project "$PROJ" -scheme QAUITests -destination "platform=iOS Simulator,id=$UDID" \
  -derivedDataPath "$DD" -resultBundlePath "$RES" CODE_SIGNING_ALLOWED=NO -skip-testing:QAUITests/F9_DeviceKeychain "${ONLY[@]}" >"$LOG" 2>&1
RC=$?
{ kill $MATCHER; wait $MATCHER; } 2>/dev/null

# 5) 캡처 추출(xcresult 첨부) -> 402폭 JPEG
mkdir -p "$SHOTS" "$QA/view"
[ -d "$RES" ] && xcrun xcresulttool export attachments --path "$RES" --output-path "$SHOTS" >/dev/null 2>&1

# 6) 요약
python3 -I - "$LOG" "$SHOTS" "$QA/view" "$RC" <<'PY'
import json, os, re, subprocess, sys
log, shots, view, rc = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
txt = open(log, errors="replace").read()
res = {}
for m in re.finditer(r"Test case '-\[QAUITests\.(\w+) (\w+)\]' (passed|failed|skipped)", txt, re.I):
    res[f"{m[1]}/{m[2]}"] = m[3].lower()
steps, skips = {}, {}
for m in re.finditer(r"error: -\[QAUITests\.(\w+) (\w+)\] : (.*)", txt):
    k = f"{m[1]}/{m[2]}"
    s = re.search(r"STEP=(.*)", m[3])
    if s: steps[k] = s[1].strip()
    else: steps.setdefault(k, m[3].strip()[:60])
for m in re.finditer(r"-\[QAUITests\.(\w+) (\w+)\] : (?:Test skipped - |.*skipped.*?: )(.*)", txt):
    skips[f"{m[1]}/{m[2]}"] = m[3].strip()[:90]
imgs = {}
mf = os.path.join(shots, "manifest.json")
if os.path.exists(mf):
    for t in json.load(open(mf)):
        tid = t.get("testIdentifier", "")
        for a in t.get("attachments", []):
            f = a.get("exportedFileName")
            if f and a.get("suggestedHumanReadableName", "").startswith("fail"):
                imgs[tid] = os.path.join(shots, f)
if not res:
    err = [l for l in txt.splitlines() if re.search(r"error:|\*\* TEST FAILED|BUILD FAILED", l)]
    print(f"BUILD/RUN FAIL rc={rc}  (.qa/flows.log)")
    for l in sorted(set(err))[:12]: print(l[:200])
    sys.exit(1)
bad = 0
out = []
for k, v in sorted(res.items()):
    if v == "passed": out.append(f"PASS {k}")
    elif v == "skipped": out.append(f"SKIP {k} {skips.get(k, '')}")
    else:
        bad += 1
        line = f"FAIL {k} {steps.get(k, '?')}"
        cls, tst = k.split("/")
        src = next((p for tid, p in imgs.items() if cls in tid and tst in tid), None)
        if src:
            dst = os.path.join(view, f"flow-{cls}-{tst}.jpg")
            subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "70", "--resampleWidth", "402", src, "--out", dst],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            line += f"  {os.path.relpath(dst)}"
        out.append(line)
print("\n".join(out[:20]))
sys.exit(1 if bad else 0)
PY

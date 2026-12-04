# Labre 시뮬레이터 QA 토큰 규칙 (근거: qa-token-research.md, 2026-11-02)
대상: iPhone 17 / iOS 26.3 / Expo SDK 58 QA 빌드(Release, EXPO_PUBLIC_QA=1; scheme labre, UDID <가림:uuid-12>). `=` 공식 계산, `~` 추정.

## 1. 낭비 요인 (새로 쌓이는 토큰. 이미지는 이후 매 턴 재독됨)
| 요인 | 크기 | 대응 |
|---|---|---|
| 원본 스크린샷 1206x2622 | =3,956 (CC가 2000px로 줄이면 ~2.4k) | 402x874 JPEG(=480)만 읽는다 |
| 이미지 누적 | 약 40장에서 캐시 전체 재작성 사례(#90716), 38장에서 32MB 한도 | 세션당 읽는 이미지 12장 이하 |
| 서브에이전트 기동 | 첫 호출 바닥 ~25-48k | 슬라이스당 3회 이하, 화면마다 띄우지 않는다 |
| 빌드 로그 성공/실패 | ~8-13k / ~3-4k (30,000자·10,000자 상한) | 파일 리다이렉트 후 오류 줄만 |
| 접근성 원본 트리 | 설정 화면 1개 309KB (~77k) | `snapshot -i`만, 화면당 1k 이하 |
| 탐색형 탭→캡처 | 화면당 ~11-20k, 20화면 ~220-400k | launch arg 순회 스크립트 |
| 5분 넘는 대기·sleep 폴링 | 서브에이전트 캐시 TTL 5분 → 전체 재작성 | 백그라운드+Monitor, 단일 호출 대기 |
| 앱 콘솔 로그 | 미측정, 폭주 가능 | `qa-logs.sh`(오류 20줄) |

## 2. 금지
1. computer use나 화면 전체 캡처로 시뮬레이터를 조작하지 않는다. 스크린샷·이미지 반환 MCP 도구(ui_view, mobile_take_screenshot 등)와 MCP 서버를 추가하지 않는다.
2. 원본 PNG를 Read하지 않는다. `.qa/*.jpg`(402x874, 몽타주, 크롭)만 읽는다.
3. 전체 트리 덤프 금지. 빌드 출력을 대화에 그대로 받지 않는다.
4. `expo run:ios`를 `--no-bundler` 없이 전경 실행 금지. 서브에이전트 안에서 Metro·빌드를 시작하지 않는다(서브에이전트 종료 시 같이 죽음).
5. 같은 명령 실패 2회 후 3회째 재시도 금지. snapshot 시간초과는 반복하지 말고 스크린샷 1장으로 전환.
6. 화면마다 서브에이전트 기동, sleep 폴링, 유료 도구, 외부 LLM으로 스크린샷을 보내는 기능(Maestro assertWithAI 등) 금지.

## 3. 권장 도구 조합 (1개)
`simctl`(부팅·launch·캡처·로그·권한) + 앱 launch arg(`-qaRoute <경로> -qaOnboarded 1`, QA 빌드 전용) + 기설치 `sips`/`ffmpeg` + Apple Vision OCR(`scripts/qa/ocr.swift`, 외부 패키지 없음). 딥링크·Metro·agent-device는 쓰지 않는다.
QA 빌드는 `EXPO_PUBLIC_QA=1`로 Release 빌드한 것이며, `_layout.tsx`의 QaRoute가 `Settings.get('qaRoute')`를 읽어 `router.replace`한다(일반 빌드에서는 env 치환으로 제거). **탭이 필요한 화면 내부 상태는 순회 대상에서 빠진다**(라우트로 직접 열리는 화면만 본다).
교훈: 시뮬레이터 `simctl openurl`의 커스텀 스킴은 "'Labre'에서 열겠습니까?" 확인 창을 띄운다(스킴 승인 plist는 iOS 26.3에서 안 먹음). 그래서 launch arg 방식을 쓴다.

교훈: openurl 확인 창은 닫히지 않고 다음 앱 위에 남아 모든 캡처를 오염시키므로, 순회 전에 재부팅하고 ALERT를 확인한다.

## 4. 절차와 예산 (신규 토큰. 단계 예산 1.5배 초과 또는 총 100k 도달 시 즉시 중단·보고, 150k 하드 상한)
0. 연결 검사(스크립트, LLM 0, 시뮬레이터 불필요): `node scripts/qa/wiring-check.mjs`. 라우트의 Placeholder, 라우트에서 닿지 않는 모듈, 실제 라우트와 안 맞는 이동 대상을 본다. 출력 15줄 이하, 예산 1k. 실패(exit 1)면 고칠 때까지 빌드로 넘어가지 않는다. 의도한 예외만 스크립트 안 목록에 이유와 함께 넣는다.
1. 빌드(메인 세션, ios/ 없어 prebuild 포함, Release QA 빌드): `qa-build.sh`. 예산 6k, 실패 시 오류 20줄만 읽고 수정. 2회 실패면 중단하고 사람에게 보고. 오류 확인 최소 명령: `grep -nE "error:|\[!\]|ld: |fatal" .expo/xcodebuild.log | sort -u | head -20`.
2. 부팅(메인): `qa-boot.sh`(bootstatus -b, 라이트 고정, 상태바 9:41). 예산 2k. 120초 초과나 실패 2회 시 중단.
3. 순회(스크립트, LLM 0): `qa-sweep.sh routes.txt`가 라우트 전부 launch·캡처·변환·OCR. 결과 표 20줄만 읽는다. 예산 4k.
4. 판정(서브에이전트 1회, 이미지는 여기서만): `qa-ax-check`의 PASS/FAIL 표 + 몽타주 3장 읽고 이상 번호와 한 줄 사유 15줄 이하로 반환. 예산 14k.
5. 문제 재현(이상 화면만): `qa-crop.sh`로 603x1311 또는 영역 크롭 1장(<=1.0k) + OCR 텍스트. 화면당 8k, 최대 4화면. 로그는 `qa-logs.sh`.
6. 수정·재검증: 수정 후 해당 라우트만 `qa-sweep.sh` 재실행(전체 재순회 금지). 이슈당 12k, 최대 3건.
예상 총합: 이상 없음 ~30k, 이상 4건·수정 3건 ~100k. 탐색형 방식은 ~220-400k + 재독(추정).

## 5. 만들어야 할 스크립트 (scripts/qa/, 출력은 모두 25줄 이하 요약, 전체는 .qa/ 파일)
- `qa-build.sh [--clean]`: `EXPO_PUBLIC_QA=1 expo run:ios --configuration Release --no-bundler --device <UDID>`를 .qa/build.log로 받음. Build Succeeded + 설치(`get_app_container`)면 끝의 `activateWindowAsync` 실패는 무시. 출력 `BUILD ok|fail exit=N secs=S` + 고유 오류 20줄(file:line).
- `qa-boot.sh`: bootstatus -b(120초), appearance light, status_bar override, simctl privacy grant. 출력 `READY udid ios`.
- `qa-sweep.sh routes.txt`: 라우트마다 `simctl terminate` → `simctl launch app.labre.app -qaRoute <경로> -qaOnboarded 1` → 연속 캡처 해시 동일까지 대기(최대 5초) → .qa/raw/NN-경로.png → .qa/view/ 402x874 JPEG(q70) → OCR을 .qa/ax/에 저장. 출력 TSV `NN route status(OK|BLANK|CRASH|TIMEOUT) chars jpg_kb`. 프로세스가 죽으면 CRASH, OCR 글자 5자 미만이면 BLANK.
- `ocr.swift`: Vision `VNRecognizeTextRequest`(ko-KR, en-US). `.qa/bin/ocr`로 한 번 컴파일해 재사용, 이미지별 `.qa/ax/<이름>.txt`.
- `qa-ax-check.mjs expect.json`: 화면별 필수 라벨(와이어프레임 명세에서 추출)과 .qa/ax/ OCR 텍스트를 공백 제거 후 포함 비교. 출력 PASS/FAIL 줄.
- `qa-montage.sh [--per 8]`: ffmpeg tile 4x2 → .qa/montage-N.jpg(1608x1748, =3,654 토큰) + 번호→라우트 텍스트.
- `qa-crop.sh png x y w h [scale]`: sips로 크롭·축소, 경로와 환산 토큰 출력. `qa-logs.sh [--since 2m]`: simctl log에서 앱 프로세스 오류만 중복 제거 20줄, 크래시면 최신 Labre 리포트 이름만.
- 훅: PreToolUse(Read)에서 긴 변 1000px 초과 이미지 차단 + 이미지 읽기 횟수 12 초과 시 차단.

## 6. 모델 배정 (비교 근거 약함, 첫 슬라이스에서 Haiku 결과를 Sonnet 1회와 대조)
- 메인(빌드·수정): Sonnet 5.5. 네이티브 오류가 2회 풀리지 않을 때만 Opus로 원인 분석.
- 판정 서브에이전트: 기계 판정(상태표·텍스트)은 `model: haiku`, 몽타주 대 와이어프레임 의미 대조는 Sonnet 5.5. Opus는 비전에 쓰지 않는다.
- 비전을 쓰는 것은 레이아웃·겹침·색·구성 일치뿐. 라벨 유무, 이동 성공, 빈 화면, 레드박스는 텍스트로 판정.

## 7. 첫 QA 실측 (2026-11-02)
- 순회·OCR·문구 대조는 LLM 0토큰으로 17개 화면을 확인했고 결함 대부분의 단서를 텍스트로 잡았다.
- 비용의 대부분은 화면 판정이 아니라 첫 네이티브 빌드와 방식 전환이었다(Q-04~06 실효 약 477k). 첫 QA 예산은 네이티브 복구를 따로 잡는다.
- 판정 서브에이전트는 이미지 3장에 약 45k를 썼다. 기동 비용이 대부분이므로 이미지 4장 이하는 메인에서 축소본을 직접 본다(약 2k).
- 수정 보고가 pass여도 OCR로 재확인한다. D-day는 한 화면만 고치고 pass로 보고됐다.
- 공통 표기 수정은 grep으로 사용처 전체를 찾은 뒤 슬라이스를 닫는다.

## 8. 탭 흐름 검증 (XCUITest, Q-10)
- 실행: 앱이 QA 빌드로 한 번 설치된 뒤 `scripts/qa/qa-flows.sh [-only F3_Cards]`. 앱을 지우고 다시 설치(온보딩 초기 상태)하고 `apps/app/qa-uitests`(빈 호스트 앱 + UI Test 타깃, 외부 패키지 없음)를 시뮬레이터에서 돌린다.
- 읽는 법: 출력은 흐름별 `PASS|FAIL|SKIP 이름 실패단계` 20줄 이내, 실패는 `.qa/view/flow-*.jpg`(402폭) 경로가 붙는다. 전체 로그는 `.qa/flows.log`, 결과 번들은 `.qa/flows.xcresult`. 3회째 같은 실패 재시도는 금지.
- 고치는 법: 요소는 화면 코드의 문구·accessibilityLabel로 찾는다(`Support.swift`, `Flows.swift`). 테스트 코드 문제는 고치고 앱 결함은 고치지 않고 FAIL로 보고한다. 삭제 시트 문구는 DECISIONS "데이터 삭제" 절에서 스크립트가 뽑아 비교한다.
- 삭제 흐름(D-229, F7_Settings·F7b_EraseCancel): 설정 › '내 데이터 모두 삭제'는 계정 삭제다. 시트(본문은 DECISIONS O-03 문구 그대로 + 지워지는 것 목록 한 줄) -> '모두 삭제' -> Apple 재인증 -> `request_account_deletion` -> 이 폰의 금고 열쇠·녹음 파일·manifest 삭제 -> 로그아웃 -> 첫 화면에 '삭제를 접수했어요. 몇 분 안에 모두 지워져요.' 한 줄. QA 빌드(목 모드)는 가짜 재인증과 가짜 접수로 끝까지 돌고, `-qaDeleteCancel 1`은 재인증 취소를 흉내 내 시트가 그대로 남고 아무것도 지워지지 않음을 본다(F7b). 실패(접수 RPC 오류·오프라인·다른 Apple ID)는 로컬을 지우지 않고 시트에 '아무것도 지우지 않았어요' 문구를 보인다(흐름 시험 `settings/accountDeletion.test.ts`). 실제 Apple 철회와 계정 행 삭제는 실기기에서만 확인된다(UNVERIFIED D-229). DECISIONS O-03 문구는 아직 '처음 화면으로 돌아가요'만 말하고 계정 삭제를 말하지 않는다(이 카드 범위 밖, 문구를 바꾸면 qa-flows.sh가 뽑는 본문도 같이 바뀐다).
- 탭 흐름은 XCUITest로 11개 테스트가 통과했다. 목 데이터 기준일과 실제 시계가 어긋나면 화면이 비거나 D-day가 깨진다. 목 모드 시계는 고정한다.
- 시뮬레이터에 iCloud 키체인이 없어 QA 빌드만 메모리 키체인을 쓴다. 동기화 키체인 동작은 실기기에서만 검증된다.

## 9. 실기기 절차 (Q-15)

(보안 관련: 생략)

## 10. 전체 경로 시험 (E-07, `pnpm live:e2e`)

(보안 관련: 생략)

## 11. 주입기 배포 묶음 (E-12, `[보안 경로 가림]`)

(보안 관련: 생략)

## 12. 맥 워커 본인 계정 자동 동기화 (E-13)

[학교 시스템 연동 세부 가림]

## 13. 금고 Supabase 제공자 Hermes 확인 (D-03)

(보안 관련: 생략)

## TestFlight 빌드 (D-116)

(보안 관련: 생략)

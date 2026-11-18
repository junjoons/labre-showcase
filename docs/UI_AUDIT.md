# Labre 앱 UI 감사 (2026-11-07, 와이어프레임 대조)

- 기준: 와이어프레임 아티팩트 `Labre UI`(slug <가림:uuid-11>, [아티팩트 주소 가림])의 `project/*.dc.html` 원문과 `docs/spec/SCREENS.md`.
- 현재 앱: `db09ef2` 코드로 새 Release QA 빌드(EXPO_PUBLIC_QA=1, 11/07 00:57 설치), 시뮬레이터 재부팅 뒤 `qa-sweep.sh`로 17개 라우트 캡처. 17개 모두 OK(/record는 애니메이션이라 ANIMATED).
- 스크린샷은 git에 넣지 않는다. 위치: `~/.claude/jobs/4b9e67a5/tmp/ui-audit/`
  - `app/NN-<route>.png`(원본 1206x2622), `app/dt-axm-root.png`·`app/dt-axm-settings.png`(Dynamic Type accessibility-medium)
  - `cmp-main-week.jpg`(위: 와이어프레임 재현, 아래: 앱. / 와 /week), `crop-headers.jpg`(헤더 원본 크기 크롭), `m1~m4.jpg`(나머지 화면 4장 묶음), `dt.jpg`(큰 글자)
  - `wf/wf-main-week@3x.png`: 와이어프레임 Main·Week 상단을 원문 스타일 값 그대로 옮겨 Chrome headless 3x로 그린 것(`wfsrc/main-week.html`). 아티팩트 공개 URL은 Cloudflare가 headless를 막고, 파일은 대화로만 읽혀 26보드 전체 렌더는 하지 않았다.
- 사용자 실기기 피드백(11/07): [주인 지시 원문 가림]. P0로 다룬다.

## 1. 디자인 시스템 대조표

### 1.1 폰트
| 항목 | 와이어프레임 원문 | 앱 현재 | 판정 |
|---|---|---|---|
| 글꼴 | `font-family: -apple-system, BlinkMacSystemFont, 'Pretendard Variable', 'Apple SD Gothic Neo', system-ui` (Pretendard woff2를 싣지만 **-apple-system이 맨 앞**) | `Text`가 폰트 로드 뒤 모든 글자를 `Pretendard Variable`(6.7MB TTF)로 강제 | 불일치. Apple 기기에서 와이어프레임은 SF Pro + Apple SD Gothic Neo로 그려진다(사용자가 본 화면도 이것). iOS 앱은 시스템 글꼴(fontFamily 미지정)이 원문과 같다 |
| 자간 | 루트 -0.01em, 제목 -0.02~-0.03em | 모든 크기에 -0.01em, 제목도 같음 | 제목 자간 누락 |
| 숫자 | tabular-nums는 날짜·시각 칸만 | 모든 Text에 tabular-nums | 과적용(본문 숫자 폭이 넓어짐) |
| 굵기 | 500/600/700/800 | 600/700/800 사용 | 일치 |
| Dynamic Type | 해당 없음(웹) | allowFontScaling 기본값(켜짐), maxFontSizeMultiplier 없음, 태그·칩·세그먼트가 고정 height라 큰 글자에서 잘림(`dt.jpg`: "완료"·"1회" 잘림, 설정 행 이름이 사라짐) | 결함 |

결정(D-21): iOS는 시스템 글꼴(fontFamily 미지정, SF Pro + Apple SD Gothic Neo)로 그리고 Pretendard TTF·useFonts·expo-font.d.ts를 지웠다. 되돌리려면 `git checkout e8bbad5 -- apps/app/assets/fonts apps/app/src/theme/expo-font.d.ts`로 파일을 복구하고 ThemeProvider에 useFonts를 되살린 뒤 `textStyle`에 `fontFamily: 'Pretendard Variable'` 한 줄을 넣는다.

### 1.2 글자 크기 (와이어프레임 → 앱 현재 → 새 기준)
사용자 피드백에 따라 iOS 기본 크기(본문 17pt)를 바닥으로 삼았고, D-32에서 실기기 피드백([주인 지시 원문 가림])으로 전 변형을 한 단계(1pt) 더 올렸다. 아래 표의 굵은 값이 현재 기준이다. 와이어프레임이 iOS 기본보다 작은 곳은 올린다. 앱 코드는 이름 없는 숫자(`size={13}` 76곳, `size={12}` 23곳, `size={11}` 4곳, 기본값 15)를 쓴다.

| 역할(새 변형 이름) | 와이어프레임 | 앱 현재 | 새 기준 pt/굵기 | 최대 배율 |
|---|---|---|---|---|
| largeTitle (Week·Settings·Recording h1) | 34/700 | 34 | **35/700**, 자간 -0.03em | 1.3 |
| title1 (Briefing·Detail·Plan·Exam·온보딩 h1) | 26~30/700~800 | 26~30 | **31/700** (Plan·Exam 800) | 1.3 |
| title2 (카드·시트 제목, 빈 상태 제목) | 19~21/700 | 20 | **23/700** | 1.4 |
| headline (헤더 제목, 버튼, 시트 버튼) | 17/600~700 | 17 | **18/600** | 1.5 |
| body (말풍선, 본문) | 15~16 | 15(기본) | **18/400** | 1.6 |
| bodyStrong (행 제목) | 15~16/600 | 15~16 | **18/600** | 1.6 |
| subhead (메타, 부가 설명, 보조 문구) | 14~15 | 13~14 | **16/400** | 1.6 |
| sectionLabel (섹션 라벨) | 13/600 fg2 | 13 | **15/600** | 1.4 |
| footnote (각주, 시각, 날짜 구분, 헤더 부제) | 12~13 | 11~13 | **14/400** | 1.4 |
| tag (상태 태그·소스 칩) | 12~13/600~700 | 12 | **14/600~700**, minHeight 26 | 1.3 |
| timer | 64/300 | 64 | 64/300 | 1.0 |
규칙: 일반 UI에 13pt 미만 금지. 고정 `height`가 있는 글자 상자는 `minHeight`로 바꾼다.

### 1.3 색상
`packages/shared/src/tokens.ts`의 LABRE_LIGHT/LABRE_DARK는 SCREENS §4 표와 값이 모두 같다(불일치 0). 문제는 **어느 토큰을 어디에 쓰는가**다.
| 항목 | 와이어프레임 | 앱 | 판정 |
|---|---|---|---|
| 페이지 배경 | 목록·상세 = `grouped`(#F2F2F7), 메신저·온보딩 = `bg` | Week·Briefing·Detail·Settings·Plan 모두 `bg`(흰색) | 흰 카드가 흰 배경에 묻혀 카드 구분이 사라짐(`m2.jpg`) |
| 유리 버튼 | glass + 0.5px glassBorder + 그림자 `0 1px 3px rgba(0,0,0,.06), 0 6px 20px rgba(0,0,0,.06)` | glass + 1px 테두리, 그림자 없음 | 불일치 |
| 주 버튼 | accent 알약 | Notify는 `fg`(검정) 배경·radius 14 | 불일치(`m1.jpg` 4번째) |
| 스위치 꺼짐 | fill 트랙 | 흰 노브 + 흐린 트랙이라 흰 배경에서 거의 안 보임 | 가독성 결함 |
| 그림자 토큰 | 카드·유리 버튼에 `c.shadow` | 토큰은 있으나 RN 스타일로 쓰는 곳 없음 | 누락 |

### 1.4 모서리·간격·구성 요소
| 항목 | 와이어프레임 | 앱 | 판정 |
|---|---|---|---|
| 뒤로 버튼 | 헤더 `padding 2px 16px 0` 안의 44 유리 원형, chevron 22 stroke 2.2 fg | 테두리 없는 accent chevron, 안전 영역 바로 아래에 붙음 | 불일치(`crop-headers.jpg`) |
| 메신저 헤더 | [달력 유리] [로고 22 + "Labre" 17/700 + 부제 12] [톱니 유리], 아래 대화와 분리 | 아이콘 자리에 글자 `▦`·`⚙`(⚙은 글꼴에 없어 [?] 상자), 로고 없음, 대화가 헤더 뒤로 비침 | P0 |
| 아이콘 | Lucide 인라인 SVG(stroke currentColor, 2~2.6) | 유니코드 글자(▦ ⚙ ✓ ×) | 불일치 |
| 로고 | 135° 그라디언트 #6FD6B4→#147258 + 흰 L + 점 | 온보딩 1: 초록 단색 사각형, 헤더: 없음 | 불일치 |
| 카드(메신저) | surface + 1px sep 테두리, radius 20 | surface radius 18, 테두리 없음(흰 배경 위에서 경계 없음) | 불일치 |
| 카드(목록) | grouped 위 surface radius 18, 내부 12×14~16 | bg 위에 그려 보이지 않음 | 불일치 |
| 섹션 라벨 | 13/600 fg2, 카드 안쪽과 같은 16 들여쓰기, 카드 위 8 | 들여쓰기 없음 | 불일치 |
| 세그먼트 | 트랙 44h radius 22, 썸 38h + 그림자, 15/600 | /week는 자체 세그먼트 radius 12, 썸 그림자 없음 | 불일치 |
| 상태 태그 | 22~24h radius 6~7 | 24h radius 7 고정 높이 | 큰 글자에서 잘림 |
| 확신도 | 5칸 미터 18×6 | 상세는 있음, 녹음 끝은 텍스트만 | 부분 |
| 녹음 컨트롤 | 3개 가운데 정렬, "수업 끝" 72 recFg 원 | 알약 3개 왼쪽 정렬 | 불일치 |

## 2. 결함 목록 (우선순위)

### P0 공통 기반
1. **글자가 작다**(사용자 실기기). 본문 15·메타 13·시각 11pt. §1.2 새 기준으로 올리고 이름 있는 변형으로 바꾼다. → D-21 (D-21 완료)
2. **Dynamic Type에서 깨짐**: 고정 height 상자 잘림, 설정 행 라벨 사라짐, 배율 상한 없음(`dt.jpg`). → D-21 (D-21 완료)
3. **글꼴**: 원문 스택은 Apple에서 시스템 글꼴. Pretendard 강제와 6.7MB 자산은 원문과 다르다. 기본안: iOS는 시스템 글꼴. → D-21 (사용자 확인 항목) (D-21 완료)
4. **헤더 아이콘 깨짐**: `▦`, `⚙`([?] 상자). 아이콘을 SVG로. → D-22 (D-22 완료)
5. **뒤로·닫기 버튼과 헤더 크롬**이 원문의 유리 44 원형·헤더 여백과 다르고, 메신저 헤더에 로고가 없으며 대화가 헤더 뒤로 비친다. → D-22 (D-22 완료)
6. **페이지 배경**: grouped여야 할 화면이 흰색이라 카드가 안 보인다(/week, /briefing, /deadline/*, /settings, /plan). → D-22(공통 Screen) + D-25~D-27(화면) (D-22 완료)
7. **앱 아이콘 없음**: `app.json`에 icon이 없어 prebuild가 흰 1024 PNG를 넣었다(`ios/Labre/Images.xcassets/AppIcon.appiconset/App-Icon-1024x1024@1x.png`가 흰색). 푸시 알림이 빈 흰 아이콘으로 뜬다(실기기). → D-23 (D-23 완료)
8. **푸시 탭 이동 없음**: D-19가 `{type:'handoff'|'approval', id:<task>}`를 보내지만 `features/push/route.ts`의 `pushTarget`에 두 type이 없어 null이 되어 아무 화면도 안 열린다. → D-24
9. **라이브 뷰 깜빡임**: `features/live/useHandoffLive.ts`가 AppState `inactive`(Face ID, 권한 창, 알림 센터)에서도 주소를 버리고 loading으로 바꿔 화면이 비었다가 다시 불러온다. 버리는 조건은 `background`뿐이어야 한다(D-04 완료 조건도 "백그라운드로 가면 버린다"). → D-24

### P1 화면별
| 라우트 | 결함 | 슬라이스 |
|---|---|---|
| `/` | 카드(승인·직접 필요·완료·브리핑·변경·확인 필요·D-1)에 1px sep 테두리 radius 20이 없어 경계가 없다. 말풍선 15pt(원문 16), 시각 11pt, 날짜 구분 12pt. 퀵 칩·컴포저(46h, 전송 원 34, 녹음 알약) 크기 정리. | D-25 |
| `/week` | 배경 bg→grouped, 날짜 구역을 surface 카드(radius 18)로 묶기, 섹션 라벨 16 들여쓰기, 자체 세그먼트를 공통 Segment(44/22)로, "바뀐 것 · 확인 필요" 구역(목에 데이터가 있으면) 표시, D-day 색 규칙(D-1·D-2 dd색, D-3 이상 중립 fill). 빈 상태(아이콘 40 + 제목 title2 + 버튼). | D-26 |
| `/briefing` | X 닫기를 유리 44로, 배경·카드 구성(핵심 3건 카드, 바뀐 것, 확인 필요, 선택 일정), 브리핑의 D-day 칩 중립색. | D-26 |
| `/deadline/*` | 배경 grouped, 정의·원문·확신도를 각각 카드로, 태그 24h(D-day 13/700, 소스 12→13), 하단 바 CTA·보조 버튼. | D-27 (D-27 완료) |
| `/settings` | 배경 grouped와 인셋 카드 묶음, 행 라벨이 긴 값에 밀려 줄바꿈되거나 큰 글자에서 사라지는 문제(라벨 고정, 값 줄임), 스위치 꺼짐 트랙 가시성, 파괴적 버튼 색(destructive). | D-27 (D-27 완료) |
| `/plan`, `/exam` | 배경·카드, 표 행 높이, Exam 태그 "시험" 톤. | D-27 (D-27 완료) |
| `/onboarding` | 로고를 그라디언트 L로, 샘플 푸시를 로고 38 카드로. | D-28 (D-28 완료) |
| `/onboarding/notify` | 주 버튼이 검정(fg)·radius 14 → 공통 Button(accent 알약), ✓ 글자 → 체크 아이콘. | D-28 (D-28 완료) |
| `/onboarding/connect`, `/onboarding/department` | 뒤로 버튼·진행 막대(4h radius 2) 한 줄 배치, 스위치 가시성(공통). | D-28 (D-28 완료) |
| `/record` | 컨트롤 3개 가운데 정렬, "수업 끝" 72 recFg 원, 레벨 막대 크기. | D-28 (D-28 완료) |
| `/record-done` | 확신도 5칸 미터 추가, 닫기 유리 버튼. | D-28 (D-28 완료) |
| `/vault`, `/live` | 공통 헤더·글자 크기만(D-21·D-22). 구조 변경 없음. | D-21, D-22 |
| D-29 회귀 수정 | /settings 연결 행 한 줄(큰 글자는 라벨 아래 상태+오른쪽 알약), Screen 아래 안전 영역, /deadline 확신도 카드 CTA 바 위 스크롤, /exam 기준일 가운데, 확신도 칸 수 0.91→4(meter.ts). 캡처 .qa/d29-*.png, qa-flows 전부 PASS. | D-29 (D-29 완료) |

### P2 다듬기(이번 묶음 밖)
- 다크 모드 전 화면 대조(Main-Dark·Settings-Dark·Detail-Dark 보드).
- 유리 버튼 실제 blur(expo-blur 미설치, 새 의존성 필요).
- 패드(S-14)·데스크톱 화면(앱은 supportsTablet false라 /pad가 폰에서 대화로 보임).
- 와이어프레임 26보드 전체 자동 렌더(아티팩트 파일을 로컬로 받는 경로가 없음).

## 3. 슬라이스와 순서
모두 한 시뮬레이터와 한 `apps/app/ios` 빌드 폴더를 쓰므로 직렬로 돈다(병렬이면 빌드·설치가 서로 덮는다).

| id | deps | 모델 | risk | 범위 |
|---|---|---|---|---|
| D-21 | - | opus/high | normal | 타입 스케일 변형, 시스템 글꼴, Dynamic Type, 공통 상자 minHeight, 모든 화면의 숫자 크기를 변형으로 |
| D-22 | D-21 | sonnet/medium | normal | 아이콘 세트, 로고, 유리 버튼·헤더(ScreenHeader), Screen 배경·안전 영역, Card 두 가지, Segment·Switch 정리 |
| D-23 | D-22 | sonnet/medium | normal | 앱 아이콘 자산과 app.json, 푸시 알림 아이콘 확인 |
| D-24 | D-23 | sonnet/medium | high | handoff·approval 푸시 탭 이동, 라이브 뷰 inactive 유지 |
| D-25 | D-24 | sonnet/medium | normal | 메신저 홈 카드·말풍선·칩·컴포저 |
| D-26 | D-25 | sonnet/medium | normal | /week, /briefing |
| D-27 | D-26 | sonnet/medium | normal | /deadline/*, /settings, /plan, /exam |
| D-28 | D-27 | sonnet/medium | normal | 온보딩 4화면, /record, /record-done |

## 4. 시각 검수 절차 (모든 UI 슬라이스 공통)
QA.md 규칙을 따른다(원본 PNG 직접 Read 금지, 축소·크롭본만, 세션당 이미지 12장 이하). 빌드는 서브에이전트 안에서도 **전경**으로 끝까지 기다린다(백그라운드로 띄우지 않는다).
1. `node scripts/qa/wiring-check.mjs` 통과.
2. `bash scripts/qa/qa-build.sh`(전경, 약 2분) → `bash scripts/qa/qa-boot.sh`(재부팅 뒤) → 영향 라우트만 적은 파일(`.qa/routes-<id>.txt`, Write로 작성)로 `bash scripts/qa/qa-sweep.sh .qa/routes-<id>.txt`. 모두 OK(또는 /record ANIMATED).
3. **실제 크기 확인**: 원본을 1pt=1px(393폭)로 줄이고 위·아래 절반을 각각 본다. `ffmpeg -i .qa/raw/NN-x.png -vf "scale=393:-1,crop=393:427:0:0" .qa/view/NN-x-top.jpg`(아래 절반은 `crop=393:427:0:427`). 같은 배율의 와이어프레임 값(SCREENS §3·§4, 이 문서 §1)과 대조한다. 본문이 17pt로 보이고 13pt 미만 글자가 없어야 한다.
4. **흐림 검사**: `ffmpeg -i .qa/raw/NN-x.png -vf "scale=393:-1,gblur=sigma=1.2" .qa/view/NN-x-blur.jpg`. 제목·행 제목·버튼 글자가 읽히고 카드 경계가 보여야 한다.
5. **흑백 검사**: `ffmpeg -i .qa/raw/NN-x.png -vf "scale=402:-1,format=gray" .qa/view/NN-x-gray.jpg`. 태그(D-day·변경·확인 필요)·스위치 켜짐/꺼짐·주/보조 버튼이 색 없이도 구분돼야 한다(글자·테두리·명암).
6. **큰 글자**: `xcrun simctl ui <UDID> content_size accessibility-medium` 뒤 같은 라우트를 다시 순회, 잘림·겹침·사라진 라벨이 없어야 한다. 끝나면 `content_size large`로 되돌린다.
7. 탭 흐름을 건드렸으면 `bash scripts/qa/qa-flows.sh` 전부 PASS(접근성 라벨 "달력"·"설정"·"뒤로"·"보내기" 등 기존 문구 유지).
8. 일반 번들에 QA 코드 없음: `env -u EXPO_PUBLIC_QA corepack pnpm --filter @labre/app bundle` 뒤 `grep -rc qaRoute apps/app/dist`가 모두 0.
9. done 메모에 캡처 파일 이름과 1~6 결과를 한 줄로 적는다. 이미지는 커밋하지 않는다.

## 5. Liquid Glass 적용(D-88~D-94)

(보안 관련: 생략)

## 6. D-159 다듬기(2026-11-14, 주인 요청)
- 탭 바: 글자 없이 아이콘만(화면 낭독 이름 유지), 아이콘 20pt medium 그림(약 −14%). 헤더 제목 칩 가로 중심 −12.2 → −0.2pt. 입력창은 캡슐 하나(+·보내기 안쪽), 좌우 여백 70.0/12.3 → 20.0/20.0, placeholder 세로 −3.1 → −0.7pt, 빈 칸은 포커스·키보드에도 50(전 103.7), 줄마다 22.7pt씩 커짐.
- 대화는 입력창·탭 바 유리 뒤로 화면 끝까지 이어지고 맨 아래 44pt만 옅게 흐려진다(투명도 줄이기는 띠). 뒤집힌 목록에 걸리는 iOS 26 가장자리 효과는 `modules/labre-scroll-edge`가 끈다(네이티브 다시 빌드 필요). 결정과 수치는 DECISIONS D-159.
- 캡처: `bash scripts/qa/d159-shots.sh <before|after> [장면]` → `.qa/d159/`, 정렬 측정 `.qa/bin/measure`(소스 `scripts/qa/measure.swift`). 주인 확인용 전후 그림 `~/Downloads/Labre_UI_1114/`. 레퍼런스 이미지를 다시 받으면 03번(화면 아래 확대)과 나란히 놓고 흐려짐 높이·짙기, 캡슐 간격, 아이콘 크기를 다시 본다.


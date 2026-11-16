# Labre 시제품 기술 설계서 v0.2

작성 2026-11-02 · 기준 문서는 Labre 사업계획서(PRD, 2026-10-25)다. Claude Code로 개발할 때 기준으로 삼는 설계서이고, 기능별 상세 스펙은 `docs/specs/`에 따로 만든다. v0.2는 computer use와 비밀번호 금고·키체인을 제품의 중심에 두도록 v0.1을 고친 판이다.

## 0. 요약

Labre는 대학생용 피클이다. 학생이 대화방 하나에서 일을 맡기면, Labre가 학생 전용 클라우드 브라우저에서 학교 사이트든 어디든 직접 조작해 끝낸다. 맡기지 않아도 마감과 공지는 먼저 알려 준다.

구조는 네 덩어리다.

| 덩어리 | 무엇 | 기술 |
|---|---|---|
| 학생 기기 | 대화방, 라이브 뷰와 넘겨받기, 금고와 키체인, 푸시 | Expo(React Native) + Swift 모듈 |
| Labre 서버 | 대화 담당, 실행 에이전트, 스킬, 정책, 예약·발송, 공지 파이프라인 | Supabase 서울(DB·Auth·Realtime·cron) + 워커(Node/TS, Fly.io) |
(보안 관련: 생략)
| 웹 콘솔 | 운영자 검수, 학생회 게시 | Next.js(Vercel) |

핵심 결정 다섯 가지는 이렇다.

1. 에이전트는 Claude의 browser 도구(`browser_toolset_20260801`)로 브라우저를 조작한다. 접근성 트리를 먼저 읽고 스크린샷은 필요할 때만 쓴다. 이 도구는 클라이언트 도구라 Managed Agents에서는 아직 못 쓰므로, 루프는 Messages API로 직접 만든다.
(보안 관련: 생략)
3. 반복되는 학교 일(로그인, LMS 마감 동기화, 공지 읽기)은 스킬로 굳혀 LLM 없이 돌린다. 깨질 때만 에이전트가 다시 탐색한다.
4. 행동은 네 등급(자동, 승인, 넘겨받기, 금지)으로 나눈다. 기본은 자동으로 자유롭게 움직이되 되돌릴 수 없는 일은 묻고, 사람만 할 수 있는 단계는 넘겨받게 하고, 다른 사람 계정 접근과 시험·퀴즈 응시와 영상 출석 채우기만 막는다.
5. 알림 문장의 날짜·과목·링크는 LLM이 아니라 DB 필드에서 템플릿으로 넣는다.

## 1. PRD에서 바뀌는 것

| PRD 내용 | 바뀌는 점 | 근거 |
|---|---|---|
(보안 관련: 생략)
(보안 관련: 생략)
| LMS는 캘린더 피드 주소를 붙여넣어 연결 | 학생 클라우드 브라우저가 금고로 로그인하고 LMS 동기화 스킬을 돌린다. 영상 마감은 ICS에 없다 | canvas-lms `public_feed`는 과제·캘린더 이벤트만 담음. 영상 마감은 LearningX `content_data.due_at` |
| 홈 화면 웹앱(PWA) | Expo 네이티브 앱. 키체인, 라이브 뷰 넘겨받기, 백그라운드 푸시, 공유 확장, 화면 꺼진 녹음이 필요하다 | iOS 웹앱은 화면 잠금 시 마이크 캡처 중단, 키체인·공유 확장 없음 |
[학교 시스템 연동 세부 가림]
| 학과·학년은 학생이 고름 | 로그인한 계정에서 읽거나 한양대 API 개발자센터 OAuth(앱 승인 필요)로 받는다 | api.hanyang.ac.kr API ID 10·35 |
| 학생회 단톡을 읽음 | 공식 경로가 없다. 공유 확장(학생이 메시지·카드를 Labre로 공유)과 학생회 직접 게시로 대체 | 피클도 카톡 읽기 방식 공개 문서 없음 |
| 정기결제 | 앱 안 디지털 구독은 인앱결제(RevenueCat) | App Store 심사지침 3.1.1, 한국 규정은 출시 때 재확인 |
| 공지 1건 [금액 가림] | 약 [금액 가림](새 토크나이저와 시스템 프롬프트 반영). 원가는 이제 computer use가 지배한다(9장) | Anthropic 가격 문서 |
| 피클 4.6점, 무료 + 월 [금액 가림] | 한국 앱스토어 4.4점(48개). 한국은 전 계정 무료 + 일일 한도(새벽 4시 초기화), Plus 판매 중단(도움말 기준) | 2026-11-02 확인 |

## 2. 설계 원칙

1. 자유롭게 움직이되 되돌릴 수 없는 일은 묻는다. 피클이 아침 브리핑을 준비하다 "자체 판단"으로 식당에 전화한 사례가 기사화됐다(연합뉴스TV 2026-10-27).
(보안 관련: 생략)
4. 반복은 스킬로 굳힌다. 같은 학교 일에 매번 LLM을 쓰지 않는다.
6. 사실은 DB에서, 판단은 LLM이 한다. Apple은 LLM 알림 요약이 가짜 헤드라인을 만들자 2025-01-16 뉴스 요약을 중단했다.
7. 학생이 전부 볼 수 있다. 라이브 뷰, 작업 단계 기록, 비밀번호 사용 기록을 앱에서 연다.
8. 연결을 끊으면 그 연결에서 나온 데이터와 위임도 지운다. 피클은 끊어도 읽은 내용이 남는다고 스스로 밝혔다.
9. 기본값은 침묵이다. 푸시는 예산 안에서만 보낸다.
10. 운영자 한 명으로도 돌아가야 한다. 스킬 실패 감시, 검수 큐, 자동 재시도를 처음부터 넣는다.

## 3. 전체 구조

```
┌─────────────── 학생 기기: Labre 앱 (Expo, iOS·iPadOS 먼저) ───────────────┐
│ 대화방 하나: 브리핑·D-1·변경 카드 + 작업 진행·승인 카드·넘겨받기·결과     │
│ 라이브 뷰: 내 클라우드 브라우저 보기, "내가 할게"로 넘겨받기              │
(보안 관련: 생략)
│ 공유 확장(카톡·인스타 공지), 수업 모드(녹음 → 서버 받아쓰기)              │
└──────┬──────────────────────────┬─────────────────────────▲─────────────┘
(보안 관련: 생략)
       ▼                          ▼                         │
┌──────────── Labre 서버: Supabase 서울 + 워커(Fly.io) ───────────────────┐
│ 대화 담당(Haiku 5.5) ─ 일 맡김 ─▶ 실행 에이전트(browser 도구 루프)        │
│        │                         ├─ 정책·승인(자동/승인/넘겨받기/금지)    │
│        │                         ├─ 스킬(로그인·LMS 동기화, LLM 없이 재생) │
│        │                         └─ credential_fill 요청(값은 안 받음)    │
│ 예약·발송(17:00 동기화, D-1 18:00, 월 08:30) ◀─ 학생별 할 일(user_items)  │
│ 공지 파이프라인(수집 → 추출 → 검수 → 대상 판단) ─────────▶ user_items     │
└──────┬───────────────────────────────┬──────────────────────────────────┘
       │ CDP                            │ 서명된 작업 토큰
       ▼                                ▼
(보안 관련: 생략)
(보안 관련: 생략)
│ 한국 IP 프록시, 라이브 뷰     │   │ 기록 먼저 → 필드에 직접 입력        │
└──────────┬───────────────────┘   └─────────────────────────────────────┘
           ▼
  한양대 LMS·포털·게시판, 장학재단 등 (2차 인증·간편인증은 넘겨받기)
```

(보안 관련: 생략)

## 4. 구성요소

### 4.1 학생 앱 (`apps/app`)

Expo 최신 SDK, Expo Router, TypeScript. 화면은 다섯이다.

| 화면 | 내용 |
|---|---|
| 대화 | 단일 스레드. 카드 종류: 브리핑, D-1, 변경, 확인 필요, 작업 진행(단계 타임라인과 중지 버튼), 승인(무엇을, 어디에, 어떤 값으로), 넘겨받기 요청, 결과(스크린샷, 접수 번호, 원문 링크) |
| 라이브 뷰 | 내 클라우드 브라우저 실시간 화면. 기본은 보기 전용, "내가 할게"를 누르면 조작 권한이 넘어오고 에이전트는 멈춘다 |
| 이번 주 | 날짜별 마감 보드, D-day와 출처 |
| 금고 | 계정 목록, 항목별 정책(자동 사용, 매번 Face ID), 위임 만료일, 사용 기록, 복구 코드 |
| 설정 | 메모리 편집, 알림 시각, 행동 허용 범위("LMS 과제 제출은 항상 허용" 같은 사전 허가), 일일 사용량 |

| 기능 | 후보 | 비고 |
|---|---|---|
| 라이브 뷰 임베드 | react-native-webview | Kernel 라이브 뷰 iframe URL, readOnly 전환 |
| 푸시·백그라운드 알림 | expo-notifications | 승인·넘겨받기 요청은 시간 민감 알림 |
| 작업 진행 스트림 | Supabase Realtime | task_steps 구독 |
| 키체인 | Expo Modules API로 Swift 모듈 직접 작성 | expo-secure-store는 iCloud 동기화를 지원하지 않음 |
(보안 관련: 생략)
| 생체 인증 | expo-local-authentication | UI 확인용. 키 보호 경계는 키체인 쪽 |
| 공유 확장 | expo-share-intent 계열 | 하나만 고른다 |
| 캘린더 | expo-calendar | 승인 후에만 |
| 인앱 구독 | react-native-purchases | 유료 출시 때 |
| 수업 모드 | expo-audio(AVAudioRecorder) 녹음 + 서버 받아쓰기(다글로 접점). 기기 안 실시간 자막(SpeechAnalyzer)은 나중 | `UIBackgroundModes: audio`(enableBackgroundRecording), 마이크 권한 |

(보안 관련: 생략)

(보안 관련: 생략)

(보안 관련: 생략)

(보안 관련: 생략)

### 4.4 클라우드 브라우저 (Kernel)

학생마다 로그인 상태가 유지되는 프로필 하나를 둔다. 같은 프로필을 두 브라우저가 동시에 쓰면 안 되므로 학생별 작업은 큐로 직렬화한다.

| 항목 | 결정 |
|---|---|
| 업체 | Kernel. 라이브 뷰 iframe 임베드와 readOnly 전환, 프로필 암호화, 화면 없는 모드가 문서로 확인된다 |
| 모드 | 예약 스킬은 화면 없는 모드(시간당 [금액 가림]), 맡긴 일과 넘겨받기는 화면 모드(시간당 [금액 가림]) |
| 한국 IP | residential 프록시를 `KR`로 쓰는 게 목표. KR 지원은 문서로 미확인이라 Phase 0 통과 조건으로 건다. 안 되면 Browserbase(내장 프록시 국가 목록에 KR이 있음)로 바꾼다 |
| 동시성 | 17:00 동기화를 16:00~17:30에 흩어 동시 세션을 줄인다 |
| 데이터 위치 | 프로필·리플레이가 미국에 저장될 수 있다. 처리방침 국외이전 표에 넣는다. 규모가 커지면 AWS 서울 자체 운영(Steel 오픈소스 또는 Playwright + 원격 화면)으로 옮긴다 |
| 녹화 | 승인·결과 증거용 스크린샷만 남기고 리플레이 보존은 최소로 |

### 4.5 실행 에이전트 (`services/worker/agent`)

Messages API로 직접 만든 루프에서 `browser_toolset_20260801`을 쓴다. 이 도구는 우리가 실행하는 클라이언트 도구라서, 각 동작(읽기, 클릭, 입력)을 Playwright로 Kernel 브라우저에 CDP로 수행하는 하네스를 만든다.

| 항목 | 결정 |
|---|---|
| 모델 | Haiku 5.5로 시작하고, 같은 동작 실패가 반복되거나 계획이 막히면 Sonnet 5.5로 올린다. Browser Use Bench v2.1(2026-10-17)에서 Sonnet 5.5 high 72.7점·[금액 가림]/작업, Haiku 5.5 xhigh 69.5점·[금액 가림]/작업이다 |
| 관찰 | `read_page`(접근성 트리) 우선, 스크린샷은 레이아웃·캡차·승인 증거가 필요할 때만 |
| 브라우저 도구 | navigate, read_page, find, left_click, type, form_input, scroll, screenshot만 연다. `javascript_exec`와 콘솔·네트워크 읽기는 끈다 |
| 커스텀 도구 | `credential_fill(item, field_ref)`, `run_skill(name, params)`, `save_skill(name)`, `ask_approval(action, summary, evidence)`, `request_human(reason)`, `report_progress(text)` |
| 한도 | 새 탐색 30~40단계, 스킬 복구 15단계, 같은 행동 3번 반복이면 중단, 작업당 토큰 상한 |
| 컨텍스트 | 오래된 스크린샷은 서버 쪽 tool result clearing으로 정리하고 Haiku 프롬프트를 100k 토큰 아래로 유지(넘으면 단가 5배) |
| 기록 | task, task_steps(동작, 대상, 결과, 스크린샷 id)를 남겨 앱에 단계 타임라인으로 보여 준다 |

### 4.6 스킬 라이브러리 (`services/worker/skills`)

자주 하는 학교 일은 처음 한 번 에이전트가 탐색하고, 성공한 경로를 코드로 굳혀 LLM 없이 재생한다. 재생 뒤에는 규칙으로 성공을 검증하고, 실패하면 에이전트로 한 번만 되돌려 새 버전을 저장한다(Stagehand `cacheDir`+`selfHeal`, Skyvern 코드 캐싱, Browser Use deterministic rerun과 같은 패턴). 첫 스킬 셋은 손으로 쓴다.

`hy.login`은 api.hanyang.ac.kr/oauth/login에서 `credential_fill`로 아이디와 비밀번호를 넣고, 2차 인증이 뜨면 넘겨받기로 보내고, 학번 선택 화면에서 (학사) 소속을 고른다. 비밀번호 오류가 나면 재시도하지 않는다(잠금 방지).

`lms.sync`는 HYU LMS HELPER(v1.5.0, MIT, `thak1411/hyu-lms-helper`의 `src/content.js`)와 같은 순서로, 로그인된 learning.hanyang.ac.kr 탭 안에서 `page.evaluate`로 실행한다.
1. [학교 시스템 연동 세부 가림](응답 앞 `while(1);` 제거)
[학교 시스템 연동 세부 가림]
[학교 시스템 연동 세부 가림]
4. `module_items[]`의 `module_item_id, title, content_type, completed, attendance_status, content_data.use_attendance, content_data.due_at, content_data.item_content_data.content_type`를 정규화
5. 보조로 `/api/v1/announcements?context_codes[]=course_{id}`(과목 공지), `/api/v1/courses/{id}/assignments?include[]=submission`(제출 상태), `/api/v1/users/self/profile`의 `calendar.ics`(세션이 깨졌을 때 쓰는 서버 백업 경로, Vault에 암호화 저장)

`lms.sync`는 화면 문구가 아니라 API 필드를 기준으로 한다. 과제 목록의 "제출물 없음"과 상세 제출 기록이 어긋난 적이 있고, 진도 막대에 -Infinity% 같은 UI 오류값이 나온 적이 있다. `use_attendance=false` 영상도 삭제나 시청 면제가 아니니 '출결 대상 아님'으로 남긴다.

그 밖의 스킬 후보는 `lms.download(course, unit)`(강의자료 묶음), `portal.profile`(소속·학년 읽기), `board.read(source)`(학과 공지), `scholarship.prefill(form)`(제출 직전에서 멈춤)이다.

### 4.7 정책과 승인 (`packages/shared/policy.ts`)

(보안 관련: 생략)

### 4.8 대화 담당 (`services/worker/interaction`)

학생과 말하는 유일한 창구다. Haiku 5.5, Messages API 도구 사용. 도구는 `deadlines_list`, `notices_search`, `item_update`, `task_create`(실행 에이전트에 일 맡김), `task_status`, `prefs_update`, `proposal_create`로 시작한다. 실행 에이전트의 보고가 이미 말한 내용이면 대화방에 다시 올리지 않는다(OpenPoke의 `wait`). 컨텍스트는 시스템 프롬프트(캐시), 학생 프로필 요약, 메모리 요약, 최근 메시지 20개이고 나머지는 도구로 조회한다.

### 4.9 능동 알림 (v0.1의 파이프라인 유지)

| 단계 | 내용 |
|---|---|
[학교 시스템 연동 세부 가림]
| 추출 | Haiku 5.5 구조화 출력(`output_config.format`), 근거 문장 원문 포함 검사, 날짜와 학사일정 검증. 구조화 출력은 Citations와 같이 못 씀 |
| 검수 | MVP는 전수 검수(학과 공지 2주 4건, 본교 하루 약 2건 수준). 검수 기록이 쌓이면 확신 높은 유형부터 자동 승인 |
| 대상 판단 | 캠퍼스, 학과 코드, 학년, 수강 과목 규칙. 규칙으로 못 푸는 조건만 [확인 필요]. '해당 안 됨' 신고가 대상 판단 데이터가 됨 |
| 예약·발송 | 마감 전날 17:00 전후로 `lms.sync`를 돌리고 18:00에 미완료만 한 푸시로 묶어 발송. [변경]은 08~21시 즉시. 월요일 08:30 브리핑. 주 5건 예산(출결·점수가 걸린 D-1과 변경은 하루 한 번 슬롯으로 묶어 예산에 막히지 않게). 21~08시 차단. 규칙은 `packages/shared/notify-policy.ts` 한 곳 |
| 문구 | 템플릿. "[D-1] 회로이론 1주차 영상 / 내일(목) 23:59까지 · 출결 반영 / LMS에서 보기" |

### 4.10 공유 확장과 수업 모드

공유 확장은 학생이 카톡 단톡 공지나 인스타 공지 카드를 길게 눌러 Labre로 보내면, Haiku 5.5가 글과 이미지를 읽어 마감 후보로 바꾸고 승인 카드를 띄운다. 다른 사람 정보가 섞일 수 있어 원문은 추출 뒤 지운다.

수업 모드는 녹음 → 서버 받아쓰기(다글로 접점) → 요약·공지 뽑기다(2026-11-16 제품 주인 결정, DECISIONS D-214). 앱이 expo-audio(AVAudioRecorder)로 AAC-LC 모노 .aac를 Documents에 녹음하고(화면이 꺼져도 75~180분, 일시정지, '방금 표시'는 녹음기 durationMillis로), 녹음마다 manifest(상대 경로 조각 목록·표시·사건 로그·상태)를 원자적으로 갱신해 앱이 죽어도 다음 실행 때 복구한다. 수업이 끝나면 올리고, 워커가 받아쓰기 업체 접점(어댑터 하나, 처음은 다글로, 하루 안에 CLOVA Speech·ElevenLabs Scribe·리턴제로로 바꿀 수 있게) 뒤에서 받아쓰고, 받아쓴 글을 Claude로 보내 요약과 교수님이 말한 공지·과제·시험 일정을 뽑아 승인 카드로 띄운다. 녹음과 받아쓴 글은 학생 계정에 남고(RLS 자기 것만) '내 데이터 모두 삭제'로 지운다. 기기 안 실시간 자막(SpeechAnalyzer)은 나중이다.

### 4.11 웹 콘솔 (`apps/web`)

Next.js(Vercel). 운영자 검수(원문과 추출을 나란히, 근거 하이라이트), 학생회 게시 폼과 도달 수, 스킬·수집기 상태(마지막 성공, 실패 연속 횟수), 학교 리포트(v2, 학과별 집계만).

## 5. 한국 사이트와 학교의 제약

[학교 시스템 연동 세부 가림]

## 6. 데이터 모델 초안

v0.1의 profiles, devices, enrollments, sources, raw_documents, notices, notice_items, user_items, deliveries, messages, proposals, memory, feedback은 그대로 두고 아래를 더한다.

(보안 관련: 생략)

(보안 관련: 생략)

## 7. 데이터가 머무는 곳

(보안 관련: 생략)

## 8. 필요한 것

[금액 가림]

## 9. 비용 감 (월, 활성 학생 1,000명, 유료 10%)

[금액 가림]

## 10. 개발 단계와 완료 조건

| 단계 | 기간 | 만드는 것 | 완료 조건 |
|---|---|---|---|
(보안 관련: 생략)
(보안 관련: 생략)
| Phase 3 공지 | 2주 | 학과·공대 수집, 추출, 검수 콘솔, 대상 판단 | 골든셋 100건에서 기한 정확 일치 95% 이상. 대상 오류는 전부 [확인 필요]로 빠짐 |
| Phase 4 운영·수익 | 2주 | 공유 확장, 학생회 폼과 도달 수, 알림톡, RevenueCat, 처리방침·약관 | TestFlight 공개 베타, 학교 협의와 법률 검토 완료 |
(보안 관련: 생략)

Phase 0부터 4까지 약 11주다. 2027-02 말 학생회 구독 링크 배포에 맞출 수 있다.

## 11. Phase 0에서 먼저 확인할 것

1. Kernel residential 프록시가 `KR`을 받는지, 그 IP로 한양인 로그인·LMS 접속이 막히지 않는지.
2. 클라우드 브라우저 로그인 때 HY-in 2차 인증(OTP·메일)이 뜨는지, 뜬다면 프로필 세션이 며칠 유지되는지(6시간, 24시간, 72시간, 7일).
[학교 시스템 연동 세부 가림]
4. Kernel 라이브 뷰를 react-native-webview로 띄웠을 때 iPhone·iPad 터치와 한글 입력(IME)이 되는지.
(보안 관련: 생략)
(보안 관련: 생략)
7. 본인 계정 Canvas 캘린더 피드에 영상 제목이 없는지(예상은 없음).
8. 한양대 정보통신처·웹 담당·API 개발자센터 문의 창구와 걸리는 시간.
9. App Store 심사지침 5.2.2(제3자 서비스 대리 접속) 관점의 심사 메모 문안.
10. iPad(iOS 26)의 SpeechTranscriber `supportedLocales`에 ko-KR이 있는지(v1.1용).

## 12. Claude Code 작업 방식

```
labre/
├ CLAUDE.md                 # 200줄 미만, 절대 규칙과 명령만
├ docs/ARCHITECTURE.md      # 이 문서
├ docs/specs/               # 기능별 SPEC.md
├ apps/app/                 # Expo
├ apps/web/                 # Next.js
├ packages/shared/          # zod 스키마, 타입, 날짜 유틸, policy.ts, notify-policy.ts, 문구 템플릿
├ [보안 경로 가림]    # 기기 쪽 암호(이 패키지만 키를 만짐)
├ services/worker/          # 대화 담당, 실행 에이전트, 스킬, 파이프라인 (Fly.io)
(보안 관련: 생략)
├ supabase/migrations/ functions/ seed.sql tests/
├ evals/extract/  evals/tasks/   # 공지 추출 골든셋, 학교 작업 시나리오
└ .claude/settings.json  agents/reviewer.md  agents/security-reviewer.md  rules/
```

기능 하나는 이 순서로 만든다. "인터뷰해서 docs/specs/<기능>.md를 써줘"로 스펙을 만들고, 새 세션에서 그 스펙만 보고 테스트부터 구현하고, 대화를 못 본 리뷰어 서브에이전트가 스펙 대비로 검수하고, 조각마다 커밋한다. 플러그인은 superpowers 하나로 시작한다(`/plugin install superpowers@claude-plugins-official`).

(보안 관련: 생략)

강제할 규칙은 훅과 deny 규칙에 둔다. 적용 전에 `/hooks`와 공식 문서로 형식을 확인한다. `format:changed`와 `check:secrets`는 따로 정의하는 스크립트다(`check:secrets`는 로그·픽스처·스냅샷에 비밀번호 테스트 마커가 섞였는지 찾는다). Stop 훅은 exit 2로 종료를 막고, 연속 8번 막히면 풀린다.

```json
{
  "permissions": {
    "deny": [
      "Read(./**/.env.production*)",
      "Bash(supabase db push:*)",
      "Bash(eas submit:*)",
      "Bash(aws kms:*)",
      "Bash(fly deploy:*)"
    ]
  },
  "hooks": {
    "PostToolUse": [
      { "matcher": "Edit|Write", "hooks": [{ "type": "command", "command": "pnpm -s format:changed" }] }
    ],
    "Stop": [
      { "hooks": [{ "type": "command", "command": "pnpm -s typecheck && pnpm -s test && pnpm -s check:secrets || exit 2" }] }
    ]
  }
}
```

MCP는 필요한 것만 켠다. Supabase MCP(`https://mcp.supabase.com/mcp`)는 개발 프로젝트에만 연결한다. Context7은 Expo·Supabase·Next.js·Kernel·Anthropic 최신 문서용이다. Playwright MCP는 웹 콘솔과 스킬 개발용이고, 로그인된 학교 계정에는 쓰지 않는다. GitHub는 `gh` CLI가 낫다. 안 쓰는 MCP는 `/mcp`에서 끈다.

스킬과 수집기는 실제 응답 픽스처가 생명이다. 게시판 HTML, LearningX JSON, 로그인 화면 접근성 트리를 비식별 처리해 `tests/fixtures/`에 넣고 테스트한다. 사이트가 바뀌면 새 픽스처를 넣고 테스트가 통과하게 고치라고 시킨다. 프롬프트를 바꾸면 `pnpm eval:extract`와 `pnpm eval:tasks`로 회귀를 돌린다.

모델은 평소 Opus 5.5나 Sonnet 5.5, 설계와 어려운 디버깅에만 Fable 5.1을 쓴다(Max에 Fable 전용 주간 한도가 따로 있다). Labre 런타임용 `ANTHROPIC_API_KEY`는 셸에 export하지 않는다. 환경변수에 있으면 Claude Code가 구독 대신 API 과금으로 바뀐다. 런타임 키는 각 서비스의 secrets에만 둔다.

## 13. 피클·뮤즈에서 가져온 것과 바꾼 것

| 피클·뮤즈(공개 자료 기준) | Labre |
|---|---|
| 피클: 사용자별 클라우드 브라우저(Kernel), 한국 프록시, 원격 브라우저 넘겨받기 | 같은 구조. 예약 스킬은 화면 없는 모드로 원가를 낮춤 |
(보안 관련: 생략)
| 뮤즈: 사용자별 VM, 하위 에이전트는 접근성 트리만 보고 JS 실행·devtools 차단, 금고가 폼을 채우는 동안 에이전트 정지, 허가 범위(1회·세션·작업·기간·영구) | 같은 원칙. `javascript_exec` 끔, 입력 중 정지, 같은 허가 범위 |
| 피클: 아침 브리핑은 한도를 안 쓰는 예약 작업, 일일 한도(새벽 4시), 초기화 티켓 | 예약 스킬·브리핑은 한도 밖, 맡긴 일은 일일 한도 |
| 피클: 승인 카드(금액이 늘면 늘어난 부분만 다시), 작업 카드와 확인 링크, 접근 기록 화면, 메모리 편집 | 같게 |
| 피클: 무단 자율 행동이 기사화, 연결을 끊어도 기억이 남음, 02 번호 전화로 스팸 취급 | 쓰기 행동은 승인 등급으로, 끊으면 삭제, 전화 대행 없음 |
| 피클: 다중 LLM 공급자, 음성 스택 | Anthropic 하나로 시작 |

## 14. 근거와 참고 코드

| 항목 | 출처(확인일 2026-11-02) |
|---|---|
(보안 관련: 생략)
| 뮤즈 보안 구조 | https://security.muse.ai/, https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/, https://www.meta.com/help/artificial-intelligence/2124746764949121 |
| Claude browser·computer 도구 | https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool, https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool |
| 에이전트 벤치마크 | https://browser-use.com/benchmarks/agents (Browser Use 자체 측정) |
| 스킬 캐시 패턴 | https://docs.stagehand.dev/v3/best-practices/deterministic-agent, https://www.skyvern.com/docs/developers/features/code-caching, https://docs.browser-use.com/cloud/agent/cache-script |
| Kernel | https://www.kernel.sh/docs/browsers/live-view, https://www.kernel.sh/docs/browsers/profiles, https://www.kernel.sh/docs/proxies/overview, https://www.kernel.sh/docs/info/pricing |
| Browserbase | https://docs.browserbase.com/features/proxies, https://docs.browserbase.com/features/contexts |
| 1Password 에이전트 자동 완성 | https://1password.com/blog/closing-the-credential-risk-gap-for-browser-use-ai-agents |
| 2-way 추가 인증 | https://developer.codef.io/common-guide/add-auth |
| 한양대 로그인·매크로 | https://portal.hanyang.ac.kr/sso/lgin.do, http://www.sgs.hanyang.ac.kr/academics/apply.php |
[법률 검토 메모 가림]
| 안전성 확보조치 기준 | https://www.law.go.kr/LSW/admRulLsInfoP.do?admRulSeq=2100000265956 |
| LMS 스킬 호출 순서 | https://github.com/thak1411/hyu-lms-helper (`src/content.js`) |
| Canvas ICS·프로필 | instructure/canvas-lms `calendar_events_api_controller.rb`(`public_feed`), `lib/api/v1/user_profile.rb` 61줄 |
| 한양 OAuth | https://api.hanyang.ac.kr/develop/auths.page |
| Poke 구조 | https://www.shloked.com/writing/openpoke, https://github.com/shlokkhemani/OpenPoke |
| 넛지 근거 | Bird 외 2021(JEBO 183), Page 외 2024(NBER w33257) |
| LLM 가격·구조화 출력 | https://docs.claude.com/en/docs/about-claude/pricing, https://docs.claude.com/en/docs/build-with-claude/structured-outputs |
| Expo 키체인 | https://docs.expo.dev/versions/latest/sdk/securestore/ |
| Claude Code | https://code.claude.com/docs/en/best-practices, https://code.claude.com/docs/en/hooks.md, https://code.claude.com/docs/en/sub-agents.md |

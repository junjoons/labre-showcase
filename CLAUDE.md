# Labre

대학생용 피클. 학생이 대화방 하나에서 일을 맡기면 학생 전용 클라우드 브라우저에서 직접 웹을 조작해 끝내고, 맡기지 않아도 해당 마감과 공지를 먼저 알려 주는 캠퍼스 AI 비서다. 첫 학교는 한양대 서울캠퍼스.
설계 기준은 docs/ARCHITECTURE.md, 보안 기준은 [보안 경로 가림], 결정 기록은 docs/DECISIONS.md다. 구현 단위는 harness/backlog.json의 슬라이스다(harness/README.md).

## 구조

- apps/app: Expo 학생 앱(대화, 라이브 뷰, 금고, 이번 주, 설정)
- apps/web: Next.js 운영자 검수 콘솔, 학생회 게시 폼
- packages/shared: zod 스키마, 타입, 날짜 유틸(Asia/Seoul), policy.ts(행동 등급), notify-policy.ts(발송 규칙), 문구 템플릿
(보안 관련: 생략)
- services/worker: 대화 담당, 실행 에이전트(browser 도구 루프), 스킬, 공지 파이프라인
(보안 관련: 생략)
- supabase: migrations, functions, seed.sql, tests(PGlite)
- evals: extract(공지 추출 골든셋), tasks(학교 작업 시나리오)

## 명령

- 설치: pnpm i
- 앱: pnpm dev:app / 웹: pnpm dev:web / 워커: pnpm dev:worker
- 슬라이스 검증: node harness/verify.mjs <id> (전체 pnpm test는 돌리지 않는다)
- 회귀: pnpm eval:extract, pnpm eval:tasks
- 외부 의존은 포트 뒤에 두고 가짜 어댑터가 기본값이다. Docker와 supabase start는 쓰지 않는다. DB 테스트는 PGlite로 한다.

## 절대 규칙

(보안 관련: 생략)
3. 실행 에이전트에게 javascript_exec와 콘솔·네트워크 읽기 도구를 열지 않는다. 페이지 안 JS 실행은 사람이 쓴 스킬 코드에서만 한다.
4. 행동 등급은 packages/shared/policy.ts 한 곳에서만 정한다. 기본 등급은 자동이다. 어떤 사이트든 이동, 읽기, 검색, 초안 작성, [법률 검토 메모 가림]. 단 학생이 말한 주소가 아니고 학교 도메인도 아닌 곳으로 쿼리·값이 붙은 이동은 승인 카드를 거친다(DECISIONS D-109 절). 제출, 전송, 업로드, 설정 변경, 삭제, 결제는 승인 카드를 거치고 학생이 항상 허용하면 자동이 될 수 있다. 금고에서 학생이 '자동 사용'으로 둔 항목으로 채운 그 로그인 폼을 항목과 같은 origin에서 한 번 제출하는 것은 학생의 항상 허용으로 보고 자동이다('매번 묻기' 항목은 승인 카드, DECISIONS Q-26). 단 에이전트가 작성했거나 작업 중 생성한 과제 파일의 제출은 항상 허용 대상에서 제외하고, 승인 카드는 이 과목의 AI 사용 허용과 AI 사용 표기를 학생이 확인해야 승인 버튼이 열린다(학생이 첨부한 자기 파일의 제출은 기존 등급). 과제 초안 작성 자체는 자동이다. 업로드는 그 작업에 학생이 첨부했거나 작업 중 생성한 파일만 한다. 캡차는 모든 사이트에서 에이전트가 시도하지 않고 바로 넘겨받기로 보낸다(판정은 policy.ts 한 곳). Cloudflare 확인 화면의 자동 통과 대기는 유지한다. 근거는 DECISIONS Q-23(Anthropic 사용 정책, 시행 2026-11-12). 2차 인증, 간편인증, 본인인증은 모든 사이트에서 넘겨받기다. 봇 탐지 회피(지문 위조, 마우스 궤적 위장, 외부 캡차 풀이 서비스)는 만들지 않는다. 브라우저 언어(ko-KR)와 시간대(Asia/Seoul) 설정, 같은 도메인 동작 간 최소 간격만 둔다. 다른 사람 계정 접근, 시험·퀴즈 응시, 영상 자동 재생으로 출석 채우기만 거절한다. 수강신청 신청·변경·취소 클릭은 금지 등급이고 항상 허용으로 풀 수 없다(조회와 안내는 자동). 근거는 사용자 결정과 한양대의 매크로 제재 안내, DECISIONS Q-24.
5. 로그인 비밀번호가 틀리면 재시도하지 않고 학생에게 넘긴다(계정 잠금 방지).
6. 알림과 카드 문장의 날짜, 과목명, 링크는 DB 필드에서 템플릿으로 넣는다. LLM 문장에 날짜를 맡기지 않는다.
7. 시각은 timestamptz(UTC)로 저장하고 표시와 발송 규칙은 Asia/Seoul로 계산한다. 야간(21:00~08:00) 발송 제한은 packages/shared/src/notify-policy.ts에서 알림 분류별로만 정한다. 현재는 제한하지 않는다(2026-11-06 사용자 결정, DECISIONS Q-25). 실사용자 배포 전 법률 검토 뒤 확정한다.
8. 한 학생의 브라우저 프로필은 한 번에 한 작업만 쓴다. 작업은 학생별 큐로 직렬화한다.
9. 수집기는 robots.txt를 지키고 LabreBot UA를 쓴다. www.hanyang.ac.kr은 학교 허가 전까지 sources.enabled=false.
(보안 관련: 생략)

## 작업 방식

- 흐름: harness/card.mjs → 구현 → harness/verify.mjs → harness/done.mjs. 카드에 없는 문서를 통째로 읽지 않는다.
- 로직은 테스트를 먼저 쓴다. 스냅샷 테스트는 쓰지 않는다. 스킬과 수집기는 tests/fixtures/의 비식별 응답으로 테스트한다.
- 대화 품질 문제(말투, 길이, 사과, 의도 오해, 반복 등)는 학생 글이나 모델 답을 낱말·정규식으로 거르는 코드로 막지 않는다. 그 장면을 evals 평가 세트에 넣고 프롬프트·도구 결과·데이터로 고친다. 코드 검사는 비밀(규칙 1), 행동 등급(규칙 4), 사실 경계(규칙 6의 날짜·과목·링크)에만 둔다(2026-11-10 사용자 승인, docs/handoff/overhaul-plan.md).
- risk: high 슬라이스는 security-reviewer 서브에이전트 검토를 받고, 사람이 diff를 읽기 전에는 머지하지 않는다.
(보안 관련: 생략)
- 실행 검증 못 한 실제 어댑터는 docs/UNVERIFIED.md에 남긴다(done.mjs --unverified).
- 마이그레이션은 새 파일로만 추가한다. 운영 DB 적용과 배포는 사람이 한다.
- 이 셸에 ANTHROPIC_API_KEY를 export하지 않는다. 런타임 키는 각 서비스 secrets에만 둔다.
- 사이트·API별 함정은 docs/DECISIONS.md의 함정 절에 있고, 해당 슬라이스 카드에 발췌된다.

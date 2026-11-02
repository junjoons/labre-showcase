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
4. 행동 등급은 packages/shared/policy.ts 한 곳에서만 정한다. 기본 등급은 자동이다. 어떤 사이트든 이동, 읽기, 검색, 초안 작성, [법률 검토 메모 가림]. 제출, 전송, 업로드, 설정 변경, 삭제, 결제, 수강신청은 승인 카드를 거치고 학생이 항상 허용하면 자동이 될 수 있다. 업로드는 그 작업에 학생이 첨부했거나 작업 중 생성한 파일만 한다. 캡차, 2차 인증, 간편인증은 넘겨받기로 보낸다. 다른 사람 계정 접근, 시험·퀴즈 응시, 영상 자동 재생으로 출석 채우기만 거절한다. 수강신청 반복 매크로 기능은 만들지 않는다.
5. 로그인 비밀번호가 틀리면 재시도하지 않고 학생에게 넘긴다(계정 잠금 방지).
6. 알림과 카드 문장의 날짜, 과목명, 링크는 DB 필드에서 템플릿으로 넣는다. LLM 문장에 날짜를 맡기지 않는다.
7. 시각은 timestamptz(UTC)로 저장하고 표시와 발송 규칙은 Asia/Seoul로 계산한다. 21:00~08:00에는 푸시를 보내지 않는다.
8. 한 학생의 브라우저 프로필은 한 번에 한 작업만 쓴다. 작업은 학생별 큐로 직렬화한다.
9. 수집기는 robots.txt를 지키고 LabreBot UA를 쓴다. www.hanyang.ac.kr은 학교 허가 전까지 sources.enabled=false.
(보안 관련: 생략)

## 작업 방식

- 흐름: harness/card.mjs → 구현 → harness/verify.mjs → harness/done.mjs. 카드에 없는 문서를 통째로 읽지 않는다.
- 로직은 테스트를 먼저 쓴다. 스냅샷 테스트는 쓰지 않는다. 스킬과 수집기는 tests/fixtures/의 비식별 응답으로 테스트한다.
- risk: high 슬라이스는 security-reviewer 서브에이전트 검토를 받고, 사람이 diff를 읽기 전에는 머지하지 않는다.
(보안 관련: 생략)
- 실행 검증 못 한 실제 어댑터는 docs/UNVERIFIED.md에 남긴다(done.mjs --unverified).
- 마이그레이션은 새 파일로만 추가한다. 운영 DB 적용과 배포는 사람이 한다.
- 이 셸에 ANTHROPIC_API_KEY를 export하지 않는다. 런타임 키는 각 서비스 secrets에만 둔다.
- 사이트·API별 함정은 docs/DECISIONS.md의 함정 절에 있고, 해당 슬라이스 카드에 발췌된다.

# 결정 기록

## 범위
- 본선 = 사업계획서 + 와이어프레임 + ARCHITECTURE v0.2. computer use(서버 클라우드 브라우저가 임의 사이트 조작)와 금고가 제품의 핵심이다.
- PRD 학습 기능 F-30~F-40은 범위 밖이다.
- 문서 우선순위: 슬라이스 acceptance > ARCHITECTURE > SCREENS > PRODUCT.

## 스택
- Expo(React Native), 모노레포 pnpm + turborepo. pnpm은 corepack으로 쓴다.
- Expo Go 불가 기능이 있어 dev build 전제. iOS 시뮬레이터 iPhone 17, iOS 26.3.

## 결제 금지와 포트
- AWS, Fly.io, Apple Developer, 유료 플랜은 못 쓴다.
- 모든 외부 의존은 포트 뒤에 두고 가짜 어댑터가 기본값이다: FakeLLM, FakeBrowser, LocalKms(node crypto), 인메모리 저장소.
(보안 관련: 생략)
- Docker 없음. DB 마이그레이션·RLS 테스트는 PGlite로(auth.uid() 스텁). `supabase start`에 의존하지 않는다.
- 앱은 데이터 제공자 인터페이스로 목 데이터와 Supabase를 교체한다. 백엔드 없이 모든 화면이 돌아가야 한다.
- 원격 저장소 없음. 푸시 금지.

## 실연동
- 준비된 실제 서비스: Supabase `labre-dev`(ref <가림:supabase-ref>, 서울), Kernel(무료 크레딧, 라이브 뷰는 non-headless만, KR 프록시 불가), Anthropic. AWS, Fly.io, Apple Developer는 여전히 없다.
- 기본값은 계속 가짜 어댑터다. 테스트와 verify는 네트워크 없이 통과해야 한다. 실연동은 `pnpm live:<이름>`으로만 돌고 `.env.local`은 그 프로세스에서만 읽는다.
- 런타임 키 이름은 `LABRE_ANTHROPIC_API_KEY`다. `ANTHROPIC_API_KEY`로 export하지 않는다.
- `pnpm db:dev:apply`는 개발 DB 전용이다. labre-dev ref를 고정하고 다른 프로젝트는 거부한다. `supabase db push` deny는 유지하고, 운영 DB 적용은 사람이 한다.
- 비용 상한: live 명령 합계 Anthropic [금액 가림] Kernel [금액 가림]. `harness/live-budget.json`에 누적하고 넘으면 live 명령이 거부한다. 금액은 응답 usage로 계산한다.
- live에서도 학교 계정, 실제 비밀번호, 실제 학생 데이터는 쓰지 않는다. 브라우저 시나리오는 공개 페이지만 쓴다.
(보안 관련: 생략)

## 하네스
- 설계서의 Stop 훅과 PostToolUse 포맷 훅은 쓰지 않는다(매 턴 전체 테스트는 과검증). `.claude/settings.json`에는 deny 목록만 둔다.
- 설계서 12장의 "docs/specs 인터뷰 후 새 세션 구현" 절차는 슬라이스 카드로 대체한다.

## 스펙 충돌 해석 (하네스 작성 중 판단)
와이어프레임과 ARCHITECTURE v0.2가 어긋나는 곳은 ARCHITECTURE를 따르고 화면 틀만 유지한다. 뒤집으려면 해당 슬라이스 acceptance를 고친다.
- S-02: ICS 주소 붙여넣기(F-02) 대신 같은 자리에 보안 로그인 카드(ARCH 4.2). "나중에 연결할게요"는 유지. ICS는 lms.sync의 서버 백업 경로로만.
(보안 관련: 생략)
- S-04: PWA 홈 화면 추가 안내는 넣지 않는다(네이티브 앱).
- F-04의 06:00 수집은 ARCH 4.9의 17:00 동기화·30분 수집으로 바꾼다. 화면 푸터의 시각은 데이터에서 온다.
- 라이브 뷰, 금고, 작업·승인·넘겨받기 카드는 와이어프레임이 없다. SCREENS 토큰과 공통 컴포넌트로 만든다.
- S-15(컴퓨터 보드)는 앱에서 뺀다(iOS·iPadOS 먼저). P1 화면 S-09·S-10·S-13·S-14는 목 데이터 UI까지만 만든다.
- 구독은 가짜 결제(상태만 변경)까지만. F-27은 만들지 않는다.

## 함정
- browser_toolset_20260801은 클라이언트 도구다. 동작은 우리 하네스가 Playwright로 Kernel 브라우저에 CDP로 수행한다. Managed Agents에서는 아직 못 쓴다.
- Haiku 5.5는 프롬프트가 100k 토큰을 넘으면 단가가 5배다. 오래된 스크린샷은 서버 쪽 tool result clearing으로 정리한다.
- Kernel 프로필은 두 브라우저가 동시에 쓰면 안 되고 저장은 통째로 덮어쓴다.
- Canvas API 응답 앞의 `while(1);`를 떼고 파싱한다.
[학교 시스템 연동 세부 가림]
- Canvas ICS에는 영상 마감이 없다. 영상 마감은 LearningX `content_data.due_at`.
- LMS 목록의 "제출물 없음"과 상세 제출 기록이 어긋날 수 있다. API의 submission, completed, attendance_status를 기준으로 한다. 진도 -Infinity% 같은 UI 오류값은 무시한다.
- `use_attendance=false` 영상도 삭제나 시청 면제가 아니다. '출결 대상 아님'으로 보여 준다.
- 학과·공대 게시판은 상단 고정글 때문에 날짜순이 아니다. 첫 페이지 전체 idx를 본 목록과 비교한다.
- 구조화 출력(output_config.format)은 Citations와 같이 못 쓴다. 근거 문장은 evidence_quote 필드로 받고 원문 포함 여부를 코드로 검사한다.
- Supabase MCP는 개발 프로젝트에만, Playwright MCP는 로그인된 학교 계정에 쓰지 않는다.

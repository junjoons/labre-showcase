# 개발 루프 하네스

한 슬라이스 = 빌더 한 번. 문서 전체를 읽지 않고 카드만 본다.

| 명령 | 하는 일 |
|---|---|
| `node harness/next.mjs [--milestone M1]` | 지금 할 수 있는 슬라이스를 레인별 JSON으로 |
| `node harness/card.mjs <id>` | 슬라이스 카드 + 참조 문서 구간 발췌 |
| `node harness/verify.mjs <id>` | 카드의 verify 패키지와 바뀐 레인 패키지를 typecheck·test. 실패만 40줄 이내 |
| `node harness/done.mjs <id> pass\|blocked "메모" [--unverified "내용"]` | 상태·진행 갱신, pass면 카드 paths와 레인 패키지 안의 바뀐 파일만 커밋 |
| `node harness/usage.mjs [--since ISO] [--until ISO] [--round n] [--session id] [--projects dir] [--no-write]` | transcript 토큰 집계(하네스 슬라이스·컨트롤타워 본문·마커 없는 서브 몫, 새 칸 `whole`), `metrics.jsonl`에 라운드당 한 줄. `--no-write`는 쓰지 않고 다시 세기만 한다 |
| `node harness/round-summary.mjs` | `{mode, cases[], reviewDue[]}` 출력. 관리자 모드 결정, reviewDue는 리뷰 표시 없는 risk high pass(호출자가 리뷰를 돌린다) |
| `node harness/new-card.mjs '<JSON>' [--no-commit] [--dry-run] [--allow-new-epic]` | 카드 등록 한 번에: 스키마 검사, 다음 빈 id(milestone 접두어), backlog lock 안에서 한 줄 형식 쓰기, 그 파일만 커밋 |
| `node harness/round.mjs compile --round N [--ids A,B \| --from-queue]` | Workflow args JSON(`{round, mode, wip, slices}`). 모드 자동 복귀 판정, 진행 중 표(claims.json) 기록 |
| `node harness/round.mjs queue add\|remove\|show <id...>` | 준비 큐(queue.json). 다음 라운드에 넣을 카드 |
| `node harness/mode.mjs status\|on\|off\|check` | 처리량 모드 스위치(아래) |
| `node harness/timing.mjs --round N` | 슬라이스별 대기·빌드·verify·리뷰 시간, 평균·최대 동시 진행 |
| `node harness/round.mjs finish --round N --result '…' [--journal <journal.jsonl>]` | (대시보드가 켜져 있으면) Workflow journal의 에이전트 시작·끝, 라운드 끝, 유료 실행 횟수·지출을 대시보드로. journal을 안 주면 라운드 시작 뒤 바뀐 것 중 이 라운드 카드를 띄운 것을 찾는다 |
| `node harness/neon.mjs run\|fix\|settle\|status\|doctor\|setup --print\|enable\|disable` | Neon([보조 모델 연동 세부 가림])·[보조 모델 연동 세부 가림] 안의 Claude(ag-sonnet, ag-opus) [보조 모델 연동 세부 가림] 빌더 실행·검증·지표. enable·disable·doctor는 `--model <모델>`(아래 'Neon 빌더') |
| `node harness/dash.mjs job start\|end …` · `dash.mjs check` | 라운드 밖 작업을 대시보드에 알리기(컨트롤타워가 손으로) · 모든 호출 모양을 `--dry-run`으로 실제 명령에 돌려 걸러 내기 확인(보내지 않음) |

## 라운드
한 라운드 = Workflow 한 번(마일스톤 또는 그 일부). 빌더들 → `usage.mjs --round n` → `round-summary.mjs` → `harness-manager`(normal은 sonnet/low, hearing은 opus/high) → 다음 라운드.
- `lessons.md`는 최대 20줄, 형식 `- [레인|all] r<라운드> 규칙`. 카드 맨 위에 레인별 8줄까지 실린다. 효과 없으면 관리자가 지운다.
- `docs/RULINGS.md` 판결은 제목의 `[id 또는 레인 또는 all]`로 카드에 실린다. 사용자 결정이 필요한 것은 `docs/NEEDS_USER.md`로 간다.
- 실패 전문은 `harness/.logs/<id>.txt`에 남는다.

## 돌리는 법
1. `node harness/round.mjs compile --round N`(또는 `--ids`, `--from-queue`)의 출력 JSON을 그대로 Workflow `args`로 넘긴다. 레인(처리량 모드는 하위 레인)끼리 동시에, 같은 그룹 안은 순서대로 돈다. `next.mjs`는 목록 보기용이다.
   끝나면 `node harness/round.mjs finish --round N --result '<Workflow 반환 JSON>'`.
2. 슬라이스마다 builder를 그 슬라이스의 model, effort로 띄운다. **프롬프트 첫 줄은 반드시 `SLICE:<id>`**(토큰 귀속용). 리뷰어도 같은 마커를 쓴다.
3. `risk: high`는 끝난 뒤 `security-reviewer`를 띄운다. 리뷰는 paths 밖 파일을 포함해 커밋 전체를 본다. 심각한 지적이 나오면 사람이 본다.
4. `blocked`는 `next.mjs`에서 빠지고 뒤따르는 슬라이스도 멈춘다. 고친 뒤 `done.mjs <id> pass "..."`로 푼다.

## 실연동
`pnpm live:<이름>`만 네트워크를 쓴다. verify는 쓰지 않는다. 합계 상한은 Anthropic [금액 가림] Kernel [금액 가림]이고 `live-budget.json`에 누적된다(DECISIONS#실연동).

## 규칙
- 레인: app=`apps/app`, web=`apps/web`, core=`packages`와 `scripts`와 `[보안 경로 가림]`, server=`services`와 `supabase`와 `evals`.
- 수정 범위(`scope.mjs`): 카드 `paths`에 레인 소유 패키지(`scripts`와 문서 제외)를 더한 것이다. 같은 레인이면 패키지 경계를 넘어도 된다. 다른 레인 패키지와 루트 파일은 `paths`에 없으면 blocked다.
- `risk: normal`은 `scope.mjs`의 `SECURITY` 경로를 `paths`에 없는 한 못 고친다. `done.mjs`가 거부한다. 넓어진 범위로 보안 리뷰를 건너뛰지 못하게 하려는 것이다.
- blocked 슬라이스가 남긴 미커밋 파일은 같은 레인 다음 pass에 함께 커밋된다.
- turbo 캐시 키: 패키지들이 서로 상대 경로로 import하므로 turbo의 패키지 해시로는 변경이 안 잡힌다. 공유 소스는 `turbo.json`의 `globalDependencies`에 넣는다. 새로운 공유 위치가 생기면 거기에 더한다.
- `backlog.json`의 `verify`: turbo 필터. 공백으로 여럿, `+bundle`을 붙이면 번들 빌드까지.
- `docs` 참조: `ARCH#4.3`, `SCREENS#S-03`, `SCREENS#4`, `PRODUCT#F-12`, `PRODUCT#N-01`, `DECISIONS#함정`, `THREAT#G-05`(표 행 하나).
- `pnpm-lock.yaml`은 M0에만 있다. 이후 패키지가 필요하면 슬라이스 `paths`에 넣고, 그 슬라이스는 다른 레인과 동시에 돌리지 않는다.
- 빌더는 git을 직접 쓰지 않는다. 커밋은 `done.mjs`가 lock으로 직렬화한다.
- 공유 파일(backlog.json, state.json, progress.md, metrics.jsonl, live-budget.json, claims.json, queue.json, mode.json, timing.jsonl)은 `harness/lock.mjs`의 이름별 mkdir lock 안에서 임시 파일에 쓰고 rename한다. lock은 `harness/.locks/<이름>`, 주인 pid가 죽었거나 오래되면 치운다. git 쓰기(done.mjs, new-card.mjs)는 모든 worktree가 공유하는 `<git 공통 디렉터리>/labre-locks/git` 뮤텍스로 직렬화한다. 그래서 Workflow 두 개가 동시에 돌아도 파일이 깨지지 않는다. backlog.json을 Edit로 직접 고치는 것은 라운드가 돌지 않을 때만 한다.

## 카드 등록
- 등록 전용 에이전트 없이 누구나 `new-card.mjs` 한 번으로 등록한다. id를 빼면 milestone 접두어의 다음 번호가 붙는다. 보안 경계 paths인데 risk normal이면 경고한다.
- 카드 키: `id`(선택), `title`, `epic`, `plain`, `milestone`, `lane`, `deps`, `model`, `effort`, `risk`, `paths`, `docs`, `acceptance`, `verify`, `kind`(선택). `epic`과 `plain`은 개발 대시보드용이고 없어도 등록되지만 경고한다.
  - `model`: `haiku`|`sonnet`|`opus`|`neon`|`ag-sonnet`|`ag-opus`. Fable은 카드·서브에이전트에 배정하지 않는다(new-card가 이유를 밝혀 거부). `neon`·`ag-*`는 risk normal만 받고 `ag-*`는 effort가 low|medium|high만이다(xhigh·max는 이유를 밝혀 거부).
  - `kind`: 일의 종류 `read`(읽기·정리) → `test`(시험 작성) → `narrow`(좁은 구현) → `normal`(보통 카드). `model: neon`·`ag-*`이면 필수이고 지금 그 모델의 사다리 단계(`neon-ladder.json`, ag-*는 모델 키)보다 높으면 거부한다. 다른 카드는 받되 쓰지 않는다. 대시보드로 보내지 않는다. Neon이 실패해 Claude로 돌아가도 카드의 `model` 값은 고치지 않는다(실제 실행 모델은 `neon-metrics.jsonl`에 남는다).
  - `epic`: 큰 일 id. 표 `chat`(대화 품질) `notify`(먼저 알리기) `ui`(UI 다듬기) `rec`(수업 녹음) `web`(웹 작업과 승인) `vault`(금고·보안) `ops`(운영 환경과 서버) `test`(테스터 배포) `repo`(제출용 저장소). 표 밖 id는 거부하며, 새 큰 일은 `--allow-new-epic`을 주면 경고만 하고 받는다(대시보드에 따로 알린다).
  - `plain`: 주인이 바로 읽을 쉬운 말 한 줄, 30자 이내(공백 포함). 30자를 넘거나 `D-`+숫자·영문 글자로 시작하면 거부한다(없으면 경고만). 대시보드에 가는 제목은 이것뿐이다(`title`·`acceptance`·`paths`는 가지 않는다).
  - 옛 카드는 고치지 않는다(대시보드 쪽이 분류해 넣었다).

## 개발 대시보드 연결 (`dash.mjs`)
- 명령은 `~/.devdash/bin/devdash`(모든 호출에 `--project labre`). 토큰·주소는 그 명령이 스스로 읽는다. 명령 파일이 없으면 조용히 건너뛴다.
- 켜고 끄기: `harness/dash.json`의 `mode` = `off`(기본) | `dry`(모든 호출에 `--dry-run`, 보내지 않고 모양만 검사) | `on`. 환경 변수 `LABRE_DASH=0`이 늘 이기고, `node --test` 안과 `CI`에서는 꺼진다(verify가 시험에 `LABRE_DASH=0`을 넘긴다).
- 실패해도 하네스는 멈추지 않는다: 호출마다 4초 제한, 결과 무시, 종료 코드 3(걸러 내기)만 한 줄 경고.
- 보내는 필드는 허용 목록뿐: 카드 id·epic·plain·상태·risk(high면 `--risk high --sensitive`)·단계·정해진 한 줄 결과('통과', '막힘', '검증 실패', '보안 리뷰에서 막힘' 등)·짧은 커밋 해시·라운드 번호·에이전트 키·역할·모델. 빌더 note·오류 본문·원 제목은 보내지 않는다.
- 실시간: 카드 등록(new-card → card upsert queued), 라운드 시작(compile → round start), 카드 단계(timing.jsonl 줄 → card phase build/verify/review/fix/integrate), 카드 끝(done → card done 또는 blocked), 통합 확인(integration-verify → event). 에이전트 시작·끝도 실시간이다(라운드 진행 중일 때만): builder_start·review_start·fix_start·통합 확인의 첫 integration_verify 줄 → `agent start`(역할 builder/review/fix/verify, 모델), done → 그 빌더·fix의 `agent end`, 통합 확인 결과 → verify의 `agent end`. 리뷰의 끝은 timing 줄 review_end에서 `agent end`('끝남', 막힘 여부는 모르니 결과는 finish가 고친다)로 보내고, 단계 줄은 `agent start` → `card phase` 순서로 보낸다(망루가 agent 변화로 큰 일을 다시 묶는다). 라운드 끝에 몰아서: journal로 에이전트 목록을 채우기(`devdash push`, 실시간을 놓친 것과 리뷰 끝), 라운드 끝(round end), 유료 실행 횟수·지출(live-budget.json → `usage set labre:chat-eval|chat-judge|anthropic|kernel|stt`). Workflow 스크립트는 셸을 부를 수 없어 journal은 끝에 읽는다.
- 에이전트 key는 실시간과 몰아 보내기가 같다: `round-N:<카드>:<역할>:<그 라운드에서 몇 번째>`(통합 확인은 `round-N:verify:1`). 같은 key라 대시보드에는 하나로 보이고, 이미 보낸 것을 finish가 다시 보내도 한 번만 반영된다. 빌더가 timing 줄 없이 죽어 재시도하면 번호가 어긋나 하나가 '도는 중'으로 남을 수 있고 라운드 끝 신호가 닫는다.
- 라운드 밖 작업: `node harness/dash.mjs job start --id job-<종류>-<이름>-<MMDD> --kind research|build|server|eval|design|other --title "쉬운 말" [--epic …] --host mac|server|cloud`, 끝나면 `job end --id … --status ok|failed [--result "한 줄"]`. `--dry-run`을 붙이면 모양만 본다.
- 작은 수정은 컨트롤타워가 builder를 `SLICE:new`로 바로 띄워도 된다. 빌더가 카드를 등록하고 이어서 구현한다(builder.md). risk high가 되면 등록만 하고 라운드로 돌린다(보안 리뷰는 Workflow에 있다).

## 처리량 모드
정의: 품질 게이트는 normal과 같다(테스트 먼저, verify, 진입점 연결, 카드가 요구하는 시각 확인, risk high의 opus 보안 리뷰와 수정). 동시에 진행하는 슬라이스를 늘리고 기다림을 없애 시간당 토큰과 완료 수를 늘릴 뿐이다. 기본은 normal이다.
- 켜기: 사용자가 요청했을 때만 컨트롤타워가 `node harness/mode.mjs on --confirm-user-request --by "<사용자>" --reason "<요청 내용>" [--wip 3]`. wip 상한 6. 자동 복귀 cooldown 중이면 거부(사용자가 다시 요청하면 `--force`), 사용률·live 트리거가 이미 걸려 있으면 거부.
- 끄기: `node harness/mode.mjs off --by "<누가>"`. 누구나 끌 수 있다. 상태: `mode.mjs status`.
- 적용: 다음 `round.mjs compile`부터. compile이 같은 레인에서 패키지가 겹치지 않는 슬라이스를 하위 레인(`server.1`, `server.2` …)으로 나누고, Workflow가 그룹을 동시에 돌리되 동시 슬라이스를 wip로 묶는다. 하위 레인의 패키지는 claims.json에 잡히고, 같은 레인의 다른 하위 레인 verify·done 범위에서 빠진다(scope.mjs). 앱 레인처럼 패키지가 하나면 나뉘지 않는다.
- 추가 게이트: 처리량 라운드 끝에 `round.mjs integration-verify`가 합쳐진 트리에서 pass 슬라이스의 verify를 다시 돌린다. 실패한 슬라이스는 수정 카드로 만든다.
- 진행 중 슬라이스는 복귀해도 게이트까지 마친다. Workflow는 시작할 때 받은 모드로 끝까지 돈다.

## 사용률 트리거 켜기 (사용자 승인 필요)
`scripts/harness/statusline.mjs`는 Claude Code statusline 입력의 `rate_limits`를 `harness/.usage-window.json`(이력 `.usage-window-history.jsonl`)에 남긴다. 설정은 하네스가 바꾸지 않는다. 사용자가 승인하면 `~/.claude/settings.json`(또는 프로젝트 `.claude/settings.local.json`)에 다음을 넣는다:
`"statusLine": { "type": "command", "command": "node /Users/<가림:사용자>/Coding/labre/.claude/worktrees/app-v0/scripts/harness/statusline.mjs", "refreshInterval": 30 }`
켜기 전에는 5시간·주간 트리거가 꺼져 있고 `mode.mjs status`가 그렇게 알린다. 값이 30분보다 오래되면 판정에서 뺀다.

## 파이프라이닝 (컨트롤타워 절차, 두 모드 공통)
1. 라운드 N이 도는 동안 다음 카드를 준비한다: 진단·계획 에이전트(또는 builder `SLICE:new`)가 `new-card.mjs`로 등록하고 `round.mjs queue add <id>`로 큐에 넣는다. 레인당 2장 정도만 쌓는다(요구가 바뀌면 버리게 된다).
2. 라운드 N이 끝나면 `finish` 다음 바로 `compile --round N+1 --from-queue`로 다음 라운드를 띄운다. 그 다음에 마이그레이션 적용, 워커 재시작(`scripts/worker/dev-watch.mjs`를 켜 두었으면 자동), iOS 빌드·설치와 사용자 기기 확인을 한다. 기기 확인을 기다리는 동안 N+1이 빌드한다.
3. 두 Workflow를 동시에 돌려도 된다. compile이 claims.json으로 진행 중 카드와 사용 중 레인(처리량 모드는 사용 중 패키지)을 피해서 고르고 `미룸 <id>: 이유`를 알린다. lockfile(pnpm-lock.yaml) 카드는 혼자만 돈다.
4. 사용자 기기 확인에서 나온 버그는 새 카드로 큐 앞에 넣는다(fix-forward, 되돌리지 않는다).
5. Workflow가 중간에 죽어 finish를 못 했으면 `round.mjs release --round N`. claim은 6시간 뒤 저절로 무효다.
6. 단계 시간은 `timing.mjs --round N`으로 본다. 평균 동시 진행(빌드 시간 합/벽시계)이 처리량 모드의 효과 지표다.

## Neon 빌더 (`neon.mjs`, D-268)

(보안 관련: 생략)

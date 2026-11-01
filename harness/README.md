# 개발 루프 하네스

한 슬라이스 = 빌더 한 번. 문서 전체를 읽지 않고 카드만 본다.

| 명령 | 하는 일 |
|---|---|
| `node harness/next.mjs [--milestone M1]` | 지금 할 수 있는 슬라이스를 레인별 JSON으로 |
| `node harness/card.mjs <id>` | 슬라이스 카드 + 참조 문서 구간 발췌 |
| `node harness/verify.mjs <id>` | 카드의 verify 패키지와 바뀐 레인 패키지를 typecheck·test. 실패만 40줄 이내 |
| `node harness/done.mjs <id> pass\|blocked "메모" [--unverified "내용"]` | 상태·진행 갱신, pass면 카드 paths와 레인 패키지 안의 바뀐 파일만 커밋 |
| `node harness/usage.mjs [--since ISO] [--round n] [--session id]` | transcript 토큰 집계, `metrics.jsonl`에 라운드당 한 줄 |
| `node harness/round-summary.mjs` | `{mode, cases[]}` 출력. 관리자 모드 결정 |

## 라운드
한 라운드 = Workflow 한 번(마일스톤 또는 그 일부). 빌더들 → `usage.mjs --round n` → `round-summary.mjs` → `harness-manager`(normal은 sonnet/low, hearing은 opus/high) → 다음 라운드.
- `lessons.md`는 최대 20줄, 형식 `- [레인|all] r<라운드> 규칙`. 카드 맨 위에 레인별 8줄까지 실린다. 효과 없으면 관리자가 지운다.
- `docs/RULINGS.md` 판결은 제목의 `[id 또는 레인 또는 all]`로 카드에 실린다. 사용자 결정이 필요한 것은 `docs/NEEDS_USER.md`로 간다.
- 실패 전문은 `harness/.logs/<id>.txt`에 남는다.

## 돌리는 법
1. `next.mjs`로 레인별 목록을 받는다. 레인마다 맨 앞 하나씩만 동시에 돌린다. 같은 레인 안은 순서대로 한다(경로 겹침은 레인 사이만 막혀 있다).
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

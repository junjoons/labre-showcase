# evals

공지 추출 골든셋(`extract/`)과 학교 작업 시나리오(`tasks/`). `pnpm eval:extract`, `pnpm eval:tasks`.

대화 평가 v2(`chat/v2/`, D-75): 체크리스트 v2.3 항목 69개(`checklist.ts`, 말-행동 코드 채점 S1~S9 포함, D-97), 시나리오 개발용 180개 + 말 바꾼 판 84개(`scenarios/dev.json`, 형식은 `SCHEMA.md`, 덩어리 3 장면 Z01~Z38 포함), 코드 검사(`checks.ts`, 상시 검사 19개 포함), 판정 보고(`report.ts`: 치명 0/N, 중대 95%·항목 하한, 핵심 pass^3, 다수결, 나빠짐, 말 바꾸기 판정 일치, 덩어리별 대응표). 심판이 필요한 항목은 '심판 필요'로 남겨 D-76이 쓴다.

- `pnpm eval:chat`: 가짜 모델로 실제 대화 파이프라인을 돌려 검사기·러너·판정 규칙을 확인한다(비용 0).
- `pnpm live:chat-eval --set dev [--core-repeats 2]`: 운영 대화 담당 모델로 개발용을 돌리고 답 전체를 `.qa/baseline/<커밋>/`에 저장한다(git 밖, `--label`을 주면 `<커밋>-<label>/`이라 같은 창에서 두 팔을 동시에 돌려도 섞이지 않는다). `--base-ref <커밋>`이면 그 커밋의 파이프라인으로 돈다. `--fresh-delays 0,3000,8000,20000`은 가짜 새 조회 지연별로 장면을 펼친다(id `<id>@<지연>`).
- `pnpm --filter @labre/evals eval:compare <저장본 A> <저장본 B>`: 같은 창 비교. 두 저장본을 턴끼리 짝지어 턴 종류(데이터·잡담·행동)별 첫 행 시간 차·호출 수 차·비용 차·느려진 짝 비율을 보인다(모델 호출 없음, 옛 저장본도 읽힌다).
- 시험용은 저장소 밖에 있고 환경 변수 `LABRE_HOLDOUT_DIR`를 줄 때만 `--set holdout`으로 돈다(컨트롤타워가 따로 실행). 결과는 그 폴더 `results/`에만 쓰고 출력은 항목별 통과율 합계와 겹침 점수뿐이다.

LLM 심판·라벨(D-76, `chat/v2/judge.ts`·`judge-rubric.ts`·`ceiling.ts`·`labels.ts`·`agreement.ts`):

- `node scripts/live/run.mjs live:chat-judge --mode prejudge [--second N]`: 라벨 고르기용 Haiku 미리 판정(전부 1회 + 핵심 많은 답 N개 2회째) → `.qa/judge/<커밋>/prejudge.json`.
- `node scripts/live/run.mjs live:chat-judge --mode shapes`: 새 버전 모양 15개(Opus) → `.qa/labels/shapes.json`.
- `node scripts/live/run.mjs live:chat-judge --mode judge [--opus-batch]`: 본판정(핵심 7개 따로, quote 확인·한 번 다시, fail·unknown은 Opus effort low 재확인, 사람 확인 목록, 버전 기록).
- `node scripts/live/run.mjs live:chat-judge --mode ceiling --a <커밋> --b <커밋> [--ideal]`: 천장 비교(순서 바꿔 두 번, 다르면 같음). `--ideal`은 실사용 14개 이상 답(`ideals.json`)과도 비교.
- `pnpm --filter @labre/evals label:page`: 라벨 화면 한 장(`.qa/labels/label.html`, 변수가 있으면 시험용 폴더 `labels/`에 60개). `label:page --relabel`은 다시 라벨할 15개.
- `pnpm --filter @labre/evals label:import <저장 JSON>`: 개발용 라벨은 `.qa/labels/labels.json`, 시험용은 시험용 폴더로. `label:agree [--split fit|check|all]`: 일치율 보고.
- 시험용은 모든 명령에서 `LABRE_HOLDOUT_DIR`가 있을 때만 읽고 그 폴더 안에만 쓰며, 출력은 항목별 합계뿐이다.

옛 회귀(`chat/scenarios.ts` 71개, `chat/gates.ts`)는 오프라인(`pnpm eval:chat`)에서만 계속 돈다. v2 대응표는 `chat/v2/legacy-map.ts`, 게이트 흡수표는 `checklist.ts`의 `GATE_ABSORPTION`. 결과표는 `docs/PROBE.md`.

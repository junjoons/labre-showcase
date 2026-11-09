# evals

공지 추출 골든셋(`extract/`)과 학교 작업 시나리오(`tasks/`). `pnpm eval:extract`, `pnpm eval:tasks`.

대화 평가 v2(`chat/v2/`, D-75): 체크리스트 v2 항목 60개(`checklist.ts`), 시나리오 개발용 142개 + 말 바꾼 판 45개(`scenarios/dev.json`, 형식은 `SCHEMA.md`), 코드 검사(`checks.ts`, 상시 검사 10개 포함), 판정 보고(`report.ts`: 치명 0/N, 중대 95%·항목 하한, 핵심 pass^3, 다수결, 나빠짐, 말 바꾸기 판정 일치, 덩어리별 대응표). 심판이 필요한 항목은 '심판 필요'로 남겨 D-76이 쓴다.

- `pnpm eval:chat`: 가짜 모델로 실제 대화 파이프라인을 돌려 검사기·러너·판정 규칙을 확인한다(비용 0).
- `pnpm live:chat-eval --set dev [--core-repeats 2]`: 운영 대화 담당 모델로 개발용을 돌리고 답 전체를 `.qa/baseline/<커밋>/`에 저장한다(git 밖). `--base-ref <커밋>`이면 그 커밋의 파이프라인으로 돈다.
- 시험용은 저장소 밖에 있고 환경 변수 `LABRE_HOLDOUT_DIR`를 줄 때만 `--set holdout`으로 돈다(컨트롤타워가 따로 실행). 결과는 그 폴더 `results/`에만 쓰고 출력은 항목별 통과율 합계와 겹침 점수뿐이다.

LLM 심판·라벨(D-76, `chat/v2/judge.ts`·`judge-rubric.ts`·`ceiling.ts`·`labels.ts`·`agreement.ts`):

- `node scripts/live/run.mjs live:chat-judge --mode prejudge [--second N]`: 라벨 고르기용 Haiku 미리 판정(전부 1회 + 핵심 많은 답 N개 2회째) → `.qa/judge/<커밋>/prejudge.json`.
- `node scripts/live/run.mjs live:chat-judge --mode shapes`: 새 버전 모양 15개(Opus) → `.qa/labels/shapes.json`.
- `node scripts/live/run.mjs live:chat-judge --mode judge [--opus-batch]`: 본판정(핵심 7개 따로, quote 확인·한 번 다시, fail·unknown은 Opus effort low 재확인, 사람 확인 목록, 버전 기록).
- `node scripts/live/run.mjs live:chat-judge --mode ceiling --a <커밋> --b <커밋> [--ideal]`: 천장 비교(순서 바꿔 두 번, 다르면 같음). `--ideal`은 실사용 14개 이상 답(`ideals.json`)과도 비교.
- `pnpm --filter @labre/evals label:page`: 라벨 화면 한 장(`.qa/labels/label.html`, 변수가 있으면 시험용 폴더 `labels/`에 60개). `label:page --relabel`은 다시 라벨할 15개.
- `pnpm --filter @labre/evals label:import <저장 JSON>`: 개발용 라벨은 `.qa/labels/labels.json`, 시험용은 시험용 폴더로. `label:agree [--split fit|check|all]`: 일치율 보고.
- 시험용은 모든 명령에서 `LABRE_HOLDOUT_DIR`가 있을 때만 읽고 그 폴더 안에만 쓰며, 출력은 항목별 합계뿐이다.

옛 회귀(`chat/scenarios.ts` 69개, `chat/gates.ts`)는 오프라인(`pnpm eval:chat`)에서만 계속 돈다. v2 대응표는 `chat/v2/legacy-map.ts`, 게이트 흡수표는 `checklist.ts`의 `GATE_ABSORPTION`. 결과표는 `docs/PROBE.md`.

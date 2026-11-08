# evals

공지 추출 골든셋(`extract/`)과 학교 작업 시나리오(`tasks/`). `pnpm eval:extract`, `pnpm eval:tasks`.

대화 말투 평가(`chat/`): 30개 시나리오와 코드 채점(D-52 출결 문구·맡김 확인·카드 순서 3개 포함). `pnpm eval:chat`은 가짜 모델로 구조만 보고 비용이 없다. `pnpm live:chat-eval`은 Haiku 5.5로 같은 시나리오를 돌린다(예약 [금액 가림], 실행 상한 3회). 결과표는 `docs/PROBE.md`.

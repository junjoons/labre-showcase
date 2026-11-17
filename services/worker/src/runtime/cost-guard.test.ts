// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 32개
// describe: cost guard
//   it: defaults are conservative
//   it: allows paid work under the cap and blocks it once the cap is reached
//   it: counts Anthropic usage by model price
//   it: logs the cap code once per day and kind, code only
//   it: persists counters and a new process sees them
//   it: resets at the next Asia/Seoul day, not UTC midnight
//   it: fails closed on a corrupt state file
//   it: allowMissing(처음 설치)이면 없는 파일을 0으로 보고 쓸 때 폴더를 만든다
// describe: capsFromEnv
//   it: uses env overrides only when they are finite non-negative numbers
// describe: 받아쓰기 하루 상한(D-215)
//   it: LABRE_WORKER_CAP_STT_USD로 바꾸고 틀린 값은 기본 [금액 가림]
//   it: 길이로 미리 아는 금액이 상한을 넘으면 fits가 false이고 기록은 실제 길이로 센다
//   it: sttUsd가 없는 예전 카운터 파일은 0으로 읽고 caps에 sttUsd가 없으면 기본 [금액 가림]
//   it: D-218 제출 전에 길이로 예약하고 진행 중 예약도 상한에 센다(같은 차례의 두 녹음이 둘 다 지나지 않게)
//   it: D-218 날짜가 바뀌어도 진행 중 예약은 이어지고 정산은 새 날에 쌓인다
//   it: D-218 정산·풀기를 못 한 예약은 다음 날까지만 세고 그 뒤엔 버린다(상한이 영영 줄지 않게)
//   it: D-218 예약 칸이 깨진 카운터 파일은 다 쓴 것으로 본다
//   it: 날짜가 바뀌면 받아쓰기 금액도 0으로 돌아간다
// describe: 수업 녹음 정리 하루 상한(D-217)
//   it: LABRE_WORKER_CAP_NOTES_USD로 바꾸고 틀린 값은 기본 [금액 가림]
//   it: 정리 사용량은 notes 칸에만 쌓이고 대화 anthropic 상한을 막지 않는다
//   it: notesUsd가 없는 예전 카운터 파일은 0, 깨진 값은 다 쓴 것으로 본다
// describe: D-224 장부 파일이 없을 때·쓰기
//   it: 파일이 없으면 0에서 시작하지 않고 모든 유료 동작을 막으며 cost.ledger_missing을 하루 한 번 남기고 파일을 만들지 않는다
//   it: init 명령이 0 파일을 만들면 재시작 없이 풀리고, 이미 있는 장부는 건드리지 않는다
//   it: 지금 맥의 장부(예전 모양)는 그대로 읽힌다
//   it: 깨진 JSON이면 0이 아니라 막는다
//   it: 동시에 50번 더해도 합이 맞고, 새 프로세스도 같은 합을 읽는다
//   it: 쓰는 중 죽어 임시 파일만 남아도 옛 장부가 읽힌다
//   it: 파일 위치는 LABRE_WORKER_COST_PATH(절대 경로·~/)로 바꾸고, 없거나 상대 경로면 저장소 .qa/worker-cost.json

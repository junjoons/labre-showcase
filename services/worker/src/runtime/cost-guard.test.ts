// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 20개
// describe: cost guard
//   it: defaults are conservative
//   it: allows paid work under the cap and blocks it once the cap is reached
//   it: counts Anthropic usage by model price
//   it: logs the cap code once per day and kind, code only
//   it: persists counters and a new process sees them
//   it: resets at the next Asia/Seoul day, not UTC midnight
//   it: fails closed on a corrupt state file
//   it: treats a missing file as zero spend and creates the directory on write
// describe: capsFromEnv
//   it: uses env overrides only when they are finite non-negative numbers
// describe: 받아쓰기 하루 상한(D-215)
//   it: LABRE_WORKER_CAP_STT_USD로 바꾸고 틀린 값은 기본 [금액 가림]
//   it: 길이로 미리 아는 금액이 상한을 넘으면 fits가 false이고 기록은 실제 길이로 센다
//   it: sttUsd가 없는 예전 카운터 파일은 0으로 읽고 caps에 sttUsd가 없으면 기본 [금액 가림]
//   it: 날짜가 바뀌면 받아쓰기 금액도 0으로 돌아간다
// describe: 수업 녹음 정리 하루 상한(D-217)
//   it: LABRE_WORKER_CAP_NOTES_USD로 바꾸고 틀린 값은 기본 [금액 가림]
//   it: 정리 사용량은 notes 칸에만 쌓이고 대화 anthropic 상한을 막지 않는다
//   it: notesUsd가 없는 예전 카운터 파일은 0, 깨진 값은 다 쓴 것으로 본다

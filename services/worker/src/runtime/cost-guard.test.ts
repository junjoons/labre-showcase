// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 11개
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

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 13개
// describe: --plan
//   it: 기본은 전체 8문항 k=1이고 예약액은 문항 수 x 문항당 상한이다
//   it: --ids B03,B08이면 문항 2개, --k는 반복 횟수로 곱한다
//   it: 1회 상한을 넘는 계획(전체 --k 2)은 거부하고 상한 안(4문항 x 2)은 허용한다
//   it: 모르는 문항·인자·잘못된 값은 던진다
//   it: 실제 진입점(index.mjs)의 마지막 줄이 JSON이다
//   it: 실제 진입점은 1회 상한을 넘는 계획을 모델·브라우저를 쓰기 전에 거부한다
// describe: scripts/live/run.mjs 연결
//   it: ENTRIES·PLANNED·EXTRA_COMMANDS·MAX_RUNS·nodeFlags에 등록돼 있고 진입 파일이 있다
//   it: package.json에 live:browser-lms 스크립트가 있다
//   it: plan.kernelUsd가 유한한 수면 예약에 반영되고, 없으면 0이다(live:chat-eval·live:chat-judge 동작 그대로)
//   it: live:chat-eval·live:chat-judge의 등록은 그대로다
//   it: 예산 상한·예산 파일·환경 검사는 건드리지 않았다

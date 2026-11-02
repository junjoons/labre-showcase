// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 9개
// describe: worker assembly
//   it: wires intake, runner and revoke when all keys exist
//   it: opens credential_fill only when the task token key exists
//   it: has no intake without the Anthropic key
//   it: startWorker polls intake on a timer and survives a throw
//   it: does not overlap polls
// describe: self auto sync
//   it: is wired only when LABRE_SELF_USER_ID is set
//   it: startWorker runs the first sync tick at start

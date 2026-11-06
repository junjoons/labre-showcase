// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 20개
// describe: worker assembly
//   it: wires intake, runner and revoke when all keys exist
//   it: opens credential_fill only when the task token key exists
//   it: wires the handoff live view rows into the runner (D-07)
//   it: startWorker clears leftover live view rows before the runner picks tasks
//   it: startWorker still starts the runner when clearing fails, and not after stop
//   it: has no intake without the Anthropic key
//   it: startWorker polls intake on a timer and survives a throw
//   it: does not overlap polls
// describe: push port (D-08)
//   it: uses the fake without APNS_* and APNs with them
//   it: hands the same port to the D-1 card path of auto sync
// describe: self auto sync
//   it: is wired only when LABRE_SELF_USER_ID is set
//   it: startWorker runs the first sync tick at start
// describe: runner openBrowser and the live session hook (D-13)
//   it: hands the CDP address only to the live hook, never in the runner result
//   it: still opens and closes the session without the hook (production)
//   it: hands the landing hook (D-18) to the runner only when live passes it
//   it: closes the session and rethrows when the live hook throws

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 7개
// describe: sessionAlive (hy-session-check와 같은 판정)
//   it: LMS 첫 화면이면 살아 있다
//   it: 다른 호스트, LMS 위 로그인·2차 인증 화면이면 풀렸다
// describe: createSelfRelogin
//   it: lists only this student’s auto Hanyang items with a short lock tag
//   it: puts one queued hy.login skill task and runs it on the runner path, returning only codes
//   it: a run that leaves no report is a failure (no lock, no notification)

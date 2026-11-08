// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 11개
// describe: sessionAlive (hy-session-check와 같은 판정)
//   it: LMS 첫 화면이면 살아 있다
//   it: 다른 호스트, LMS 위 로그인·2차 인증 화면이면 풀렸다
// describe: createSelfRelogin
//   it: lists only this student’s auto Hanyang items with a short lock tag
//   it: puts one queued hy.login skill task and runs it on the runner path, returning only codes
//   it: a run that leaves no report is a failure (no lock, no notification)
// describe: 예약 동기화: 빈 LMS 결과로 지우지 않기 (D-56)
//   it: 즐겨찾기 과목 0개면 이전 행이 없어도 user_items와 출결을 바꾸지 않는다
//   it: 과목은 있고 항목 0개인데 이전 행이 있으면 user_items를 바꾸지 않는다
//   it: 이전 행이 없는 정상 빈 결과와 항목이 있는 결과는 그대로 쓴다

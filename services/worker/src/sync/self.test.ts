// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 25개
// describe: sessionAlive (hy-session-check와 같은 판정)
//   it: LMS 첫 화면이면 살아 있다
//   it: 다른 호스트, LMS 위 로그인·2차 인증 화면이면 풀렸다
// describe: createSelfRelogin
//   it: lists only this student’s auto Hanyang items with a short lock tag
//   it: 작업 params에 internal: true를 늘 달고, 무인 회차에만 unattended: true를 더 단다 (D-269, D-321)
//   it: puts one queued hy.login skill task and runs it on the runner path, returning only codes
//   it: 로그인이 ok로 끝났을 때만 onLoggedIn을 부른다 (D-286, 뒤이은 LMS 403을 차단 신호로 세는 기준)
//   it: a run that leaves no report is a failure (no lock, no notification)
// describe: 예약 동기화: 빈 LMS 결과로 지우지 않기 (D-56)
//   it: 즐겨찾기 과목 0개면 이전 행이 없어도 user_items와 출결을 바꾸지 않는다
//   it: 과목은 있고 항목 0개인데 이전 행이 있으면 user_items를 바꾸지 않는다
//   it: 이전 행이 없는 정상 빈 결과와 항목이 있는 결과는 그대로 쓴다
//   it: 출결 읽기 실패 시 이유 코드를 붙이고, 마감 동기화가 성공했으면 부분 실패를 구별해 남긴다
// describe: attendanceFailureCode (D-347)
//   it: lmsFailureCode가 이미 분류한 코드는 그대로 유지한다
//   it: unknown인 오류는 종류별 안전한 코드로 나누고 원문·주소·과목명을 싣지 않는다
// describe: 예약 동기화: 과제·토론 부분 실패 (D-70)
//   it: 실패한 과목을 writeItems에 지킬 과목으로 넘기고 사유 코드를 남기며 modules 행은 쓴다
//   it: 지울 후보에서 실패한 과목의 기존 행은 빠지고 다른 과목은 남는다(그 과목 과제 행 유지, 다른 과목은 갱신)
// describe: withLmsPage 실패 단계(D-63)
//   it: 세션 열기의 네트워크 실패(깨어난 직후 DNS 없음)는 session_open·network, 붙지 않는다
//   it: 비용 상한은 session_open·budget, Kernel 오류 상태는 session_open·http_503(세 자리, D-264)
//   it: 비용 가드가 세션 열기 전에 동기로 던져도 session_open·budget(D-67, collect_budget 아님)
//   it: CDP에 붙지 못하면 connect 단계이고 만든 세션을 지우고 사용 시간을 센다

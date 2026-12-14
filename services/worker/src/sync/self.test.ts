// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 36개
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
// describe: withLmsPage: 글자 판정이 막아도 같은 세션의 LMS 응답이 살아 있으면 job을 돈다 (D-649 5다)
//   it: 12/14 장면: 공지 낱말이 앞 1000자 안에 있어 checkPage가 막힘으로 읽어도 API가 200이면 job이 돈다, 확인은 한 번(store.add +1), 운영자 알림·신호 0
//   it: (라) 공지 글이 앞 1000자 밖이라 checkPage는 낱말을 못 보고 sessionAlive만 false인 변형도 job이 돈다(login_required 아님), 확인은 한 번
//   it: 같은 세션에서 확인은 한 번만: checkPage와 sessionAlive가 둘 다 확인을 원해도 요청 1건
//   it: API가 401이면 지금 판정 그대로다: checkPage 낱말이면 lms_blocked + page_check_only + 운영자 알림 1건, job 없음, 새 신호·정지 0
//   it: API가 401이고 낱말이 앞 1000자 밖이면 login_required(지금 동작), job 없음
//   it: API가 200이어도 배열이 아니면(로그인 HTML) 확인 실패로 본다
//   it: 정상 LMS 화면(공지 글자 없음, 로그아웃 링크)은 API를 부르지 않는다: 요청 추가 0, job 실행
//   it: LMS가 아닌 호스트(SSO 로그인 화면)는 확인하지 않고 login_required다
//   it: 가드가 없는 호출(확인 수단 미주입)도 같은 탭의 고정 경로 한 번으로 확인한다
//   it: API 본문은 로그·푸시·기록 어디에도 남지 않는다

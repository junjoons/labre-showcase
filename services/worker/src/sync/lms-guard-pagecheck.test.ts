// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 33개
// describe: 글자 판정은 그 세션만 멈춘다(D-644 1)
//   it: lms_blocked를 던지지만 신호 기록·정지·브레이크 로그는 없고 why와 page_check_only가 남는다
//   it: 같은 학생이 이어서 begin하면 정지 없이 열린다
//   it: 서로 다른 두 학생이 걸려도 전체 브레이크가 없고 제3의 학생이 열린다
//   it: [학교 시스템 연동 세부 가림]만 맞은 경우(제목과 본문에 걸쳐 blockWhy는 null)도 classify.page 로그와 같은 무게다
//   it: 낱말이 없는 화면은 그대로 통과하고 알림도 없다
// describe: 운영자 알림 하루 한 번(D-644 2)
//   it: 운영자에게 정확히 1건, 같은 날 같은 학생 반복은 0건, 다른 학생은 따로, 다음 KST 날은 다시 1건
//   it: 학생 본인에게 가는 푸시는 없다(정지 푸시 없음)
//   it: 조용한 시간에는 안 보내고 quiet 로그, 지난 뒤 다시 걸리면 그 날 1건이 간다
//   it: 조용한 시간이 같은 KST 날 안에 끝나면 그 날 1건이 간다(새벽 -> 아침)
//   it: 보내기가 실패하면 로그만 남고, 다음 회차에 다시 시도한다
//   it: operatorId가 없으면 푸시 없이 lms.page_check_operator_missing만 남는다
//   it: 푸시 본문·로그·기록에 화면 글 조각·숫자 id·경로가 없다
// describe: 그대로여야 하는 길(회귀)
//   it: 방금 다시 로그인한 학생의 403은 http_403 신호·정지 푸시, 다시 로그인하지 않은 403은 LMS_RELOGIN·신호 없음
//   it: 429는 즉시 전체 브레이크와 운영자 브레이크 푸시
//   it: report(blocked_page|challenge|captcha)는 지금처럼 신호로 센다(report 경로 불변)
// describe: 글자보다 사실이 먼저다: checkPage(facts, confirm) (D-649 5가)
//   it: LMS 호스트에서 confirm이 true면 던지지 않고 ignored_session_ok 한 줄만 남긴다: page_check_only·운영자 알림·신호·정지 0, 같은 학생 begin이 다시 열린다
//   it: 제목 낱말·classify만 맞은 경우(blockWhy null)도 같다
//   it: confirm이 false·던짐·없음이면 D-644 그대로: lms_blocked + page_check_only + 운영자 알림 1건, 정지·브레이크 0
//   it: 한양대 로그인 호스트(api.hanyang.ac.kr)의 막힘 낱말에는 confirm을 부르지 않고 D-644 그대로 막는다
//   it: 막힘 낱말이 없는 정상 화면은 confirm을 부르지 않는다(요청 수 추가 0)
//   it: 허용 목록·하나의 경로: 확인 경로는 허용 목록 변경 없이 이미 허용돼 있다
// describe: 세션 확인 요청은 정직하게 세고 새 차단 신호를 만들지 않는다: confirmSession (D-649 5나)
//   it: 200 + 배열 본문이면 true: 요청 1건과 응답 바이트를 한 번 세고 출구 상한도 한 번 지난다
//   it: 401·그 밖 오류·배열이 아닌 본문은 false이고 새 신호·정지·브레이크·재로그인 의심·멈춤이 없다. 요청은 센다
//   it: 403은 false일 뿐 신호·정지·세션 멈춤·재로그인 의심(suspects)·재로그인 코드가 없다
//   it: 429만은 기존 요청처럼 신호를 남기고 세션을 멈춘다(전체 브레이크 + 운영자 푸시)
//   it: 하루 요청 상한에 닿았으면 보내지 않고 false(상한에 정직하다)
//   it: 세션이 이미 멈췄으면(다른 요청이 막힘) 보내지 않고 false
//   it: 로그·푸시·기록 어디에도 응답 본문이 없다

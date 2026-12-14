// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 23개
// describe: 경로 상수
//   it: 즐겨찾기 과목 경로(lms-sync FAVORITES_PATH)를 그대로 쓴다
// describe: isSessionBody
//   it: ${name} → ${want}
// describe: onLoginPath
//   it: /login·/oauth 아래만 로그인 중간 화면이다
// describe: lmsSessionOk
//   it: LMS https 화면에서 200 + API 경로 + 배열 글이면 true, 호출은 고정 경로 한 번
//   it: 빈 배열(즐겨찾기가 없는 학생)도 로그인된 것이다
//   it: 호스트가 LMS가 아니거나 http이거나 포트가 다르면 부르지 않고 false
//   it: 401 JSON·로그인 HTML(200이지만 배열 아님)·최종 주소가 로그인 경로·다른 origin이면 false
//   it: sameOriginGet이 던지거나 없으면 false이고 절대 던지지 않는다
// describe: createSessionConfirm
//   it: 같은 주소(쿼리·조각 뺀 것)는 기억해서 폴링마다 다시 부르지 않는다
//   it: 실패한 결과도 기억하고 로그는 unconfirmed다
//   it: 한 인스턴스에서 서로 다른 주소 3번까지만 부르고 넘으면 false + lms_session.limit
//   it: fresh는 기억을 무시하고 상한 밖에서 한 번 더 부른다(별도 1번)
//   it: sameOriginGet이 없는 어댑터는 false이고 던지지도 세지도 기록하지도 않는다
//   it: LMS 호스트가 아닌 화면은 false로 기억하고 로그는 unconfirmed다(요청은 보내지 않는다)
//   it: 로그에는 ascii 코드와 호스트+경로뿐이다(쿼리·긴 숫자·본문 없음)
// describe: probeLmsSession(sync 쪽)
//   it: 고정 경로를 한 번 GET하고 배열 글이면 true
//   it: 배열이 아니거나 던지면(2xx가 아니면 pageTransport가 던진다) false이고 던지지 않는다

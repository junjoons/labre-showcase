// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 14개
// describe: createSupabaseLectures
//   it: claim_lecture_notes로 집고 행을 읽는다
//   it: 구간은 idx 순서로 1000개씩 끝까지 읽는다
//   it: 녹음 상태를 바꾸면 updated_at을 같이 쓴다
//   it: LMS 항목은 그 학생의 kind=lms만 읽는다
//   it: 저장은 lecture_notes_save 하나로 하고 true일 때만 true
//   it: 오류는 동작 코드만 싣고 uuid가 아닌 id는 거부한다
// describe: createSupabaseLectureRegister(D-219)
//   it: approved이고 안 넣은 것과 알림이 빈 registered를 결정 순으로 집고 녹음 과목을 붙인다
//   it: 행 넣기는 같은 id면 덮지 않는다(ignoreDuplicates)
//   it: 지우기는 그 학생의 oral 행만
//   it: registered 적기는 approved·빈 registered_item_id일 때만이고 바뀐 행이 없으면 false
//   it: 알림 번호·사유와 실패는 코드 꼴만 받고 상태를 걸어 쓴다
//   it: 오류는 동작 코드만 싣는다

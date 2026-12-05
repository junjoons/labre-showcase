// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 25개
// describe: 즐겨찾기 과목·종류 대응
//   it: 즐겨찾기 과목 목록은 운영 파서가 읽고, 과목 id는 장면 과목 순서대로 정해진다
//   it: 장면 문서 종류가 메뉴 종류로 이어지고 material만 목록이 닫혀 있다
// describe: 종류별 응답 모양(D-151 실측 키, while(1); 머리)
//   it: notice: title·message·posted_at·attachments·read_state, 다른 과목 공지는 안 섞인다
//   it: assignment: 운영 파서가 읽고 제출 상태가 장면 항목에서 온다
//   it: submission_comment: 코멘트와 score·grade, read_status는 오지 않는다. 성적 문서의 점수도 같이 온다
//   it: grade: enrollments grades에 점수 합 비율, 성적 문서가 없는 과목은 null
//   it: syllabus: 과목 객체의 syllabus_body
//   it: discussion(게시판 문서)·message(과목 필터와 받은 편지함)
//   it: 한 건 본문 경로: 공지 view는 빈 댓글, 대화 단건은 auto_mark_as_read=false로만 열린다
// describe: 닫힌 종류와 그 밖 경로
//   it: page·quiz는 404, file_list는 401, 모르는 경로와 LearningX는 404
//   it: 메뉴의 모든 종류를 한 번씩 읽어 열린 여덟 종류만 200이다(게시판은 런치 뒤 Bearer)
//   it: 호출 기록이 남고(읽음 표시 시도 포함) 장면 자료가 바뀌면 다음 읽기에 반영된다
// describe: LearningX 과목 게시판(D-160, D-157 실측 키)
//   it: 런치 전에는 400, 런치 뒤 묶음(과목당 하나, 글 수) → 글 목록(items, 본문 content) → 한 건을 운영 파서가 읽는다
//   it: 조회수 올리기(view_count)는 거절하고 기록한다. 다른 게시판 id·Canvas 경로는 404
// describe: D-412 고장 주입 자리(tap)
//   it: tap이 없으면 응답이 그대로다(옛 동작 불변)
//   it: before는 읽기마다 (종류, 과목)을 받고 과목 목록·글 한 건 열기에는 불리지 않는다
//   it: before가 던지면 그 읽기만 그 오류로 끝나고 다른 읽기는 정상이다
//   it: 로그인 만료는 before보다 먼저다(tap이 불리지 않는다)
//   it: shapeDoc은 공지·LearningX 글에만 불리고 served는 응답에 실린 글마다 한 번 불린다
//   it: 글 위치(id)는 모양을 바꿔도 그대로다

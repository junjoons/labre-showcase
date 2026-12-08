// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 20개
// describe: Canvas 과제·토론 파싱 (D-70)
//   it: while(1);를 떼고 실측 칸(기한, 열리는 날, 제출 상태, 토론형 과제)을 읽는다
//   it: 배열이 아니면 던지고(부분 실패로 처리), 틀린 항목 하나는 건너뛴다
// describe: collectLms: modules + 과제 + 토론 (D-70)
//   it: 과목마다 modules 뒤에 과제·토론 목록을 GET으로만 읽는다
//   it: modules에 없던 과제(미제출·열리기 전)를 더하고 같은 과제·토론은 한 건으로 합친다
//   it: 합칠 때 기한·열리는 날·제출은 Canvas 값, 영상 길이·출결·module id는 modules 값을 살린다
//   it: 미제출은 열린 행, 제출·채점 완료는 submitted 행(D-73 결정 a), 기한 없는 토론도 due_at null 행으로 저장한다(D-516). 기한이 지난 미제출도 저장한다
//   it: 낸 시각(D-203): 과제·토론형 과제는 submission.submitted_at, 안 냈거나 과제와 안 묶인 토론은 null, 행에도 같은 값이다
//   it: id: 과제·토론 종류별 앞머리, 재수집과 modules만 읽힌 경우에도 같은 id, 영상 행 id는 예전과 같다
// describe: content_id 없는 항목의 제목+기한 합치기 (D-70)
//   it: 제목(공백·대소문자 정규화)과 기한이 같으면 한 건
//   it: 제목만 같고 기한이 다르면 두 건
// describe: 부분 실패 (D-70, 실패를 항목 없음으로 보지 않는다)
//   it: 한 과목 과제 500이면 그 과목만 partialCourses와 사유 코드, 다른 과목은 정상
//   it: modules만 성공하고 과제·토론이 전부 실패해도 modules 행은 만든다
//   it: 응답이 배열이 아니어도(파싱 실패) 부분 실패다
// describe: 상한 (D-70)
//   it: 한 쪽이 꽉 차면 다음 쪽을 읽되 MAX_LMS_PAGES를 넘지 않는다
//   it: 과목은 MAX_LMS_COURSES개까지만 읽는다

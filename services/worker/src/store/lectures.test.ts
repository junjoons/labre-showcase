// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 23개
// describe: createSupabaseLectures
//   it: claim_lecture_notes로 집고 행을 읽는다
//   it: 구간은 idx 순서로 1000개씩 끝까지 읽는다
//   it: 녹음 상태를 바꾸면 updated_at을 같이 쓴다
//   it: LMS 항목은 그 학생의 kind=lms만 읽는다
//   it: LMS 항목은 마감 없는 행을 뒤로 정렬한다(D-564)
//   it: 저장은 lecture_notes_save 하나로 하고 true일 때만 true
//   it: 오류는 동작 코드만 싣고 uuid가 아닌 id는 거부한다
// describe: createSupabaseLectureRegister(D-219)
//   it: approved이고 안 넣은 것과 알림이 빈 registered를 결정 순으로 집고 녹음 과목을 붙인다
//   it: 행 넣기는 같은 id면 덮지 않는다(ignoreDuplicates)
//   it: 지우기는 그 학생의 oral 행만
//   it: registered 적기는 approved·빈 registered_item_id일 때만이고 바뀐 행이 없으면 false
//   it: 알림 번호·사유와 실패는 코드 꼴만 받고 상태를 걸어 쓴다
//   it: 오류는 동작 코드만 싣는다
// describe: createSupabaseLectureReader (D-221)
//   it: 모든 읽기는 학생 id로 먼저 거르고, 받아쓴 구간은 녹음 id와 학생 id를 같이 건다
//   it: uuid가 아니면 던지고, 오류에는 동작 코드만(글 없음)
//   it: 메모리 판도 학생 것만, 기간은 from 이상 to 미만
// describe: D-235 낱말이 든 녹음만 고르기(matching)
//   it: 무늬: 두 글자 이하는 낱말 전체, 세 글자 이상은 앞·뒤 두 글자(세 글자면 첫·끝도), 글자 없는 낱말이면 null
//   it: 메모리: 그 학생 구간 중 조각이 든 녹음만, 넘긴 순서대로(경계에 걸친 낱말도)
//   it: Supabase: 녹음 id만 읽고, 한 쪽이 차면 찾은 녹음을 빼고 다시 묻는다

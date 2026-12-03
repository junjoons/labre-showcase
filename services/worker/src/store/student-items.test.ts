// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 14개
// describe: createMemoryStudentItems
//   it: insert는 같은 id가 있으면 덮지 않는다(멱등)
//   it: insert는 이미 있는 lms·oral 행과 id가 겹쳐도 덮지 않는다
//   it: remove는 그 학생의 kind student 행만 지운다
//   it: get은 그 학생의 kind student 행만 읽고 없으면 null이다(D-329)
//   it: countActive는 그 학생의 kind student 중 폐기·완료가 아닌 행만 센다
//   it: 잘못된 id·날짜·필드는 던진다
// describe: createSupabaseStudentItems
//   it: insert는 user_items에 onConflict id, ignoreDuplicates로 upsert한다
//   it: remove는 user_items에서 id·user_id·kind student 조건으로 지운다
//   it: get은 user_items에서 id·user_id·kind student 조건으로 한 행을 읽는다(D-329)
//   it: countActive는 user_items에서 user_id·kind student와 폐기·완료 제외 필터로 센다
//   it: 잘못된 입력이면 client를 부르지 않고 던진다
//   it: 저장소 실패는 storeFailure로 동작 코드와 분류만 싣는다(본문 없음)

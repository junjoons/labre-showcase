// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 27개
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
// describe: listOpen (D-403 마감 읽기 어댑터)
//   it: ① 두 학생과 다른 kind 행이 섞여도 해당 학생의 student 행만 돌려준다(Supabase 필터 확인 포함)
//   it: ② 폐기·완료·done status 행은 빠지고 pending 및 status 없는 행은 나온다
//   it: ③ due_at 오름차순으로 정렬한다
//   it: ④ 상한 100개를 넘으면 due_at이 가장 가까운 100개만 돌려준다
//   it: ⑤ 세 구현(Supabase·메모리·워커 저장소)이 같은 입력에 같은 결과를 돌려준다
//   it: ⑥ Supabase 판이 오류를 받으면 storeFailure 분류 오류로 던지고 오류 글에 title·course 값이 없다
//   it: ⑦ UUID가 아닌 userId는 세 구현 모두 student_items.bad_id로 던진다
//   it: ⑧ facts-reader의 StudentDeadlineReader에 대입되고 createFactsReader.list가 마감 항목을 같은 모양으로 돌려준다
// describe: 공지에서 찾은 행(D-505)
//   it: validateRow는 두 사유만 받는다
//   it: get·listOpen은 찾은 행만 reason을 싣고 학생이 알린 행의 읽기 모양은 그대로다
//   it: facts-reader는 찾은 행을 external로, 알린 행은 student_said로 내보낸다

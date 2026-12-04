// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 7개
// describe: 턴 기록 저장소(D-358)
//   it: Supabase판은 turn_traces에 insert 한 번, userId가 있고 말 글 칸은 없다
//   it: 인자 userId가 행의 user_id를 정한다
//   it: 쓰기 실패는 던지지 않고 false이며 재시도하지 않는다
//   it: 네트워크 예외도 던지지 않는다
//   it: 행 모양이 어긋나면(말 글 칸·코드 모양) 보내지 않고 false
//   it: 메모리판은 행을 모으고 실패를 흉내 낼 수 있다

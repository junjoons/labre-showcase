// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 7개
// describe: 발걸음 기록 저장소(D-535)
//   it: Supabase판은 work_steps에 insert 한 번, 말 글 칸은 없고 모든 행에 userId를 덮어쓴다
//   it: 빈 배열은 유효한 userId일 때 호출 없이 true, uuid가 아니면 false다
//   it: 쓰기 실패(500)는 던지지 않고 false이며 재시도하지 않는다
//   it: 네트워크 예외·동기 예외를 던지는 client에도 던지지 않고 false다
//   it: 하나라도 스키마 위반이면 아무 행도 보내지 않고 false다
//   it: 메모리판은 userId 덮어쓰기·스키마 검증·failNext를 Supabase판과 같이 한다

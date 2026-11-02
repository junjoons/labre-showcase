// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 14개
// describe: Supabase 저장소
//   it: get은 id로 한 행을 읽고 없으면 null이다
//   it: list는 필터를 열 조건으로 바꾸고 null은 is.null이다
//   it: put은 upsert, delete는 id 조건 삭제다
//   it: 실패하면 코드만 싣고 행 내용은 싣지 않는다
//   it: 포트의 모든 저장소가 맞는 테이블을 가리킨다
// describe: 철회 RPC 어댑터
//   it: claim은 user_id를 userId로 바꾸고 complete와 prune을 부른다
//   it: RPC 실패는 던진다(작업을 완료한 것으로 치지 않는다)
// describe: 진입점
//   it: 환경 변수가 없으면 인메모리로 돌고 처리기를 등록하지 않는다
//   it: Supabase만 있고 Kernel 키가 없으면 처리기는 없다
//   it: 둘 다 있으면 철회 처리기를 등록한다
//   it: 주기마다 철회 틱을 돌리고, 던져도 다음 차례에 다시 돈다

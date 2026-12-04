// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 6개
// describe: createSupabaseMemories().createFact (D-402)
//   it: memory_fact_create RPC를 부르고 p_user는 입력 userId, p_body는 입력 body 그대로 보낸다
//   it: superseded가 null이면 빈 목록이고 숫자는 Number로 돌려준다
//   it: 55000은 MemorySuppressedError, 55001은 MemoryLowerOriginError
//   it: 그 밖 오류는 분류 오류(StoreError)로 던지고 오류 글에 body 값이 없다
//   it: 행이 오지 않으면 분류 오류로 던진다

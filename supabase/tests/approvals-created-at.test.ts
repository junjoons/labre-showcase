// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 8개
// describe: approvals.created_at (D-641)
//   it: (1) created_at 없이 넣은 행은 지금 시각이 채워지고, 같은 id로 upsert해도 값이 유지된다
//   it: (2) 050까지만 적용한 DB에 051을 적용하면 작업 생성 시각·decided_at·null로 채운다
//   it: (3) 051을 한 번 더 적용해도 오류가 없고 값이 그대로다
//   it: (4) 학생이 자기 승인의 created_at을 바꾸면 42501, status 결정은 된다
//   it: (5) 학생이 INSERT에서 과거 created_at을 줘도 now() 근처로 덮인다
//   it: (6) 다른 학생의 승인 행은 여전히 보이지도 바뀌지도 않는다
//   it: 트리거 함수는 search_path가 비어 있고 학생이 직접 부르지 못한다

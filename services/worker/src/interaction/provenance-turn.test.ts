// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 10개
// describe: 출처 관문: 사건 턴(D-102)
//   it: 부작용 도구 8개는 사건 턴에서 {accepted:false, reason:event_turn}이고 아무것도 바뀌지 않는다
// describe: 출처 관문: 인자에 LMS 글(D-102)
//   it: 이번 턴 결과의 제목이 task 목표에 섞이면 거부하고 일을 만들지 않는다
//   it: 제목 문자열이 기억 문장에 섞이면 인용이 맞아도 저장하지 않는다
//   it: 학생이 같은 말을 직접 했으면 허용한다(제목을 말로 옮김)
//   it: history 경계 안 옛 데이터 카드의 LMS 글이 인자에 섞여도 거부한다
//   it: 외부 글이 없는 턴의 부작용 도구는 그대로 돈다
// describe: 조용한 기억 흔적(D-102)
//   it: 같은 턴에 신뢰 못 할 결과가 있었던 asked:false 저장은 memory.saved.untrusted_turn

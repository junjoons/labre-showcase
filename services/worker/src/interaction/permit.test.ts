// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 7개
// describe: D-515 permit() 결정표
//   it: 링 꺼짐이면 어떤 입력이든 defer(D-514 뒤 옛 판정 그대로)
//   it: 링 안 학생 차례 deadline_add: clean만 student, tainted·unknown은 external(모르면 오염)
//   it: 링 안 사건 턴 deadline_add는 오염 상태와 상관없이 event_turn 거절
//   it: 등급표에 없는 도구는 링 안에서도 defer(옛 판정으로 넘김)
//   it: 속성: clean이 아니면 어떤 입력으로도 label student가 나오지 않는다(전수)
//   it: 속성: 순수하다(같은 입력은 같은 출력, 입력을 바꾸지 않는다)

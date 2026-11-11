// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 21개
// describe: interaction adapter
//   it: builds Haiku params with cached system, tool schemas and alternating messages
//   it: Haiku 5.5 설정: adaptive 사고, medium effort, 사고가 들어갈 max_tokens(D-48)
//   it: reply 도구 스키마는 말풍선 개수·길이 상한을 싣고, item_update는 id가 아니라 번호를 받는다
//   it: 입력이 있는 대화 도구는 모두 스키마를 싣는다(live G2: date_show를 빈 입력으로 부름, D-50)
//   it: 같은 턴 도구 루프의 assistant 블록(thinking 포함)은 바꾸지 않고 돌려준다
//   it: thinking 블록의 글은 답 글로 옮기지 않고 stop_reason을 넘긴다
//   it: 빈 응답도 빈 턴으로 돌려준다
//   it: maps text and tool_use blocks and reports usage
//   it: 모델을 넘기면 그 모델로 부르고 사용량도 그 모델로 알린다(D-61 live 평가 --model)
//   it: is undefined without a key
// describe: 기억 블록과 기억 도구 스키마(D-57)
//   it: 기억 블록은 system 두 번째 블록에 캐시로 들어가고, 없으면 블록이 둘이다
//   it: remember는 strict이고 모든 칸이 required, 추가 칸은 없다
// describe: 대화 기록 캐시 표시(D-85)
//   it: 이번 학생 메시지(마지막 user 글)에 표시를 달고 앞 메시지는 그대로 둔다
//   it: 조용한 기억 system 메시지는 표시 뒤에 두어 학생 메시지가 마지막 표시가 된다
//   it: 같은 턴 도구 루프가 이어지면 마지막 도구 결과 블록에도 표시를 단다
//   it: 표시는 system·기억 블록 포함 최대 4개다
//   it: 같은 턴 두 번째 호출의 messages는 첫 호출 messages의 확장이다(표시 위치만 옮겨 간다)
//   it: 응답의 usage를 InteractionTurn에 실어 준다

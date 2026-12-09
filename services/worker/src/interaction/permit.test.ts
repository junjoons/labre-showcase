// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 16개
// describe: D-515 permit() 결정표
//   it: 링 꺼짐이면 어떤 입력이든 defer(D-514 뒤 옛 판정 그대로)
//   it: 링 안 학생 차례 deadline_add: clean만 student, tainted·unknown은 external(모르면 오염)
//   it: 링 안 사건 턴 deadline_add는 오염 상태와 상관없이 event_turn 거절
//   it: 등급표에 없는 도구는 링 안에서도 defer(옛 판정으로 넘김)
//   it: 속성: clean이 아니면 어떤 입력으로도 label student가 나오지 않는다(전수)
//   it: 속성: 순수하다(같은 입력은 같은 출력, 입력을 바꾸지 않는다)
// describe: D-627 permit() 넓힌 입력
//   it: 모든 조합(도구 2 × 출처 4 × 오염 3 × kind 4 × 시작한 일 수 × 쓰기 수 × 링)이 손으로 적은 표와 같다
//   it: 속성: 링 끔이면 모든 입력이 defer, system_event는 allow·need_approval이 아니다, task_start는 allow가 아니다
//   it: 속성: 등급표에 없는 도구는 넓힌 입력을 줘도 defer
//   it: task_create는 학생 차례(student_message·accepted_offer)에서 옛 길 그대로 defer, system_event는 event_turn(옛 출처 관문과 같은 거절)
//   it: 상한 수가 이상한 값(음수·NaN·무한)이면 상한으로 본다
//   it: 상수: 도착 차례 일 1, 부탁당 쓰기 3, 하루 쓰기 10
//   it: askOriginOf: 학생 글이 있으면 student_message, 없고 starter가 student면 student_ask_arrival, 그 밖은 system_event
//   it: 속성: 넓힌 입력에서도 순수하다(같은 입력은 같은 결과, 입력 객체를 바꾸지 않는다)

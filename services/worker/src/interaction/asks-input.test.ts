// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 13개
// describe: 능력 질문·행동 부탁의 되묻기(D-395)
//   it: ① 교수님께 메일 대신 보내줄 수 있어? → 도구 없이 asking_student: 되돌림 0, 깨움 길 없음
//   it: ② 캘린더에 넣어줘: feature_request + asking_student → 통과
//   it: ③ 수강신청 대신 눌러줘 → 통과
//   it: ④ 대조: 이번 주 마감 알려줘에 읽기 없이 asking_student → 되돌림 유지
//   it: ⑤ 대조: 능력 질문이어도 읽기 도구를 불렀으면 지금처럼 통과(asked_input 아님)
// describe: asksActionWithoutRead(D-395)
//   it: 능력 질문·행동 부탁은 참, 데이터를 묻는 말은 거짓
// describe: 코드가 한 일·정당한 거절 뒤 되묻기(D-398, CS08·OF03)
//   it: ① CS08 모양: 이 턴 accept_offer 성공 + answered + "9시로 바꿨어요" 꼴 → 되돌림 0·nudge 코드 0·ask.handoff_after_nudge 0
//   it: ② 대조: 코드가 한 일이 없고 읽기·도구 사실도 없는 answered "9시로 바꿨어요" 꼴 → unsupported 되돌림 유지
//   it: ③ OF03 모양: task_create 결과 irreversible_not_ordered + asking_student → 통과·깨움 길 안 감
//   it: ④ 대조: 거절 없이 읽기도 안 한 asking_student("어떤 과목이요?") → 되돌림 유지

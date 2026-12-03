// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 7개
// describe: 처음 연결한 학생의 첫 마감 질문(D-314)
//   it: (a) 자료 0건 + 새 조회가 상한 뒤 성공 → createTask 안 부름, shown_to_student first_load, 뒤에서 끝나면 마감 카드가 올라간다
//   it: (b) 자료 0건 + 상한 뒤 실패 → createTask 안 부름, 뒤에서 LMS_STILL_FAILED_LINE으로 닫는다
//   it: (c) 자료 0건 + 새 조회가 바로 실패 → 지금처럼 createTask를 부른다
//   it: (c-2) 자료 0건 + 새 조회 의존성이 없으면 지금처럼 createTask를 부른다
//   it: (d) 결과 사건 턴은 자료 0건 + 상한 초과여도 지금처럼 no_data_event_turn이다
//   it: (e) 같은 학생이 그 사이 다시 물으면 앞 조회가 대체된다(deadlineGen, background_superseded)

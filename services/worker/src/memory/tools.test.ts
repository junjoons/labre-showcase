// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 11개
// describe: remember(D-57)
//   it: 근거 문구가 이번 턴 학생 글에 있으면 저장하고 카드와 JSON 결과를 준다
//   it: 같은 slot·scope를 다시 저장하면 코드가 이전 것을 대체한다
//   it: 도구 결과·LMS 글에서 온 문구(학생 글에 없음)와 사건 턴은 quote_not_found
//   it: 민감·비밀·권한은 저장 없이 약속 없는 템플릿 한 문장, 값은 되풀이하지 않는다
//   it: 형식·말투 요청은 better_as_setting으로 돌린다
//   it: 잊은 slot은 suppressed, 날짜가 든 본문과 모르는 키는 invalid_input, 한 턴 상한은 limit
//   it: until은 서울 기준 오늘·이번 주·학기 끝
// describe: forget·list_memories(D-57)
//   it: forget은 바로 지우고 되돌리기 카드, all은 확인이 필요하다
//   it: list_memories는 최대 30개, 종류·검색어로 거르고 본문은 모델에게만 준다

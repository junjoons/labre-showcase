// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 9개
// describe: 장면 1-4: 금고 항목 없는 로그인 화면에서 끝내지 않고 넘긴다 (D-280)
//   it: ask_student(login_needed) → 넘겨받기 행 1(로그인 문구)·푸시 1·세션 close 0으로 대기 → 다 했어요 → 루프 재개 → done, close 1
// describe: 넘기지 않는 경우 (D-280 3)
//   it: www.google.com/sorry 화면에서 ask_student → 넘겨받기 0, 푸시 0, 모델은 not_here를 받는다
//   it: 3번째 호출은 넘기지 않고 ask_limit: 넘겨받기 2·푸시 2, 셋째 결과는 ask_limit
//   it: 학생 턴에서 만든 작업이 아니면(params의 student_urls가 없는 옛 행) 도구도 지시문도 내놓지 않는다
//   it: 옛 행에서 모델이 그래도 부르면 실행하지 않고 넘겨받기 0이다
//   it: 학생 턴 작업에는 도구가 붙는다
//   it: 무인 스킬 회차(unattended)는 LLM 루프를 돌지 않아 ask_student를 내놓을 자리가 없다

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 12개
// describe: R2 어디서 막혔어: task_status의 blocked (D-275 2 나)
//   it: 학번 선택에서 멈춘 상태 + '[실사용 대화 가림]' → 도구 결과에 blocked affiliation_pick·student_must_act false, 다시 로그인 다음 일 없음
//   it: 넘겨받기가 열려 있는 waiting_human: 요약이 고정 문장 other여도 학번 선택 로그인이면 affiliation_pick, 캡차면 captcha·학생이 할 일
//   it: 끝난 일·도는 일에는 blocked가 없다
// describe: R2 같은 상태의 새 조회 실패: lms_problem login_pick (D-275 2 가)
//   it: 쿨다운인데 마지막 로그인이 학번 선택에서 멈췄으면 login_pick('풀려 있어요' 없음)과 ask_affiliation_once
//   it: 그 밖 쿨다운은 login_wait 그대로이되 로그인이 풀렸다고 하지 않는다
// describe: R3 틀린 짐작: 시스템 규칙 (D-275 3)
//   it: '[실사용 대화 가림]' 턴의 시스템 프롬프트에 알림창 자동 처리 사실과 짐작 정정·떠넘김 규칙이 있다
// describe: R5 내부 사정 걸러 내기: 말풍선 (D-275 4)
//   it: 대본 응답에 '이 차례'·'read_page'가 든 문장은 학생 행에서 빠지고 나머지 문장은 나간다
//   it: 말풍선이 모두 내부 사정이면 고정 한 줄만 나간다

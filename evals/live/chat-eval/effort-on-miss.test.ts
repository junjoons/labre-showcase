// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 22개
// describe: isMissResult: 빗나감 도구 결과
//   it: 데이터 도구 0건과 lms_problem
//   it: task_create는 not_started·already_running만
//   it: 결과가 있거나 다른 도구면 빗나감이 아니다
//   it: JSON이 아니거나 모양이 다르면 빗나감이 아니다
// describe: EffortOnMissLLM: 첫 빗나감 뒤 같은 턴만 high
//   it: 학생 말에 처음 답할 때는 medium
//   it: 도구 결과가 정상이면 계속 medium
//   it: 0건 결과 뒤 호출은 high이고 같은 턴의 이어지는 호출도 high
//   it: 다음 학생 턴은 다시 medium이다(앞 턴의 빗나감을 끌고 가지 않는다)
//   it: 사건 턴도 새 턴이고, 사건 턴 안의 빗나감은 그 턴만 high
//   it: 턴 번호는 학생 메시지가 바뀔 때만 올라가고 take가 비운다
//   it: 반환값은 고른 어댑터의 응답 그대로
// describe: --effort-on-miss 인자
//   it: 없으면 null, high면 high
//   it: 모르는 값은 거부한다
//   it: --effort와 같이 쓸 수 있다(기본 팔이 그 effort)
// describe: effortStats: 발동 비율
//   it: 회차마다 턴을 따로 세고 발동한 턴 비율을 낸다
// describe: chat-judge --recheck-max (D-150 effort 팔 심판은 Opus 재확인 최대 8회)
//   it: 없으면 기본 20, 0~20 정수만 받는다
//   it: 계획은 재확인 호출을 이 상한으로 센다

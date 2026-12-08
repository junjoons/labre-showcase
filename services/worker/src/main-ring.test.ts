// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 16개
// describe: expForUserFromEnv + LABRE_RING_USERS (D-595)
//   it: 명단이 없으면 주인만 켜진다(지금 동작)
//   it: 명단 팀원 둘과 주인만 켜지고 목록 밖은 꺼진다(대소문자 무관)
//   it: all이면 비지 않은 모든 학생이 켜진다
//   it: LABRE_EXP가 없으면 명단만으로는 아무것도 안 켜진다
//   it: 주인 id가 비어 있으면 명단이 있어도 undefined다
//   it: 잘못된 항목은 무시하고 코드 ring.bad_member.<n>만 남기며 uuid는 로그에 없다
// describe: stepLogHooksFromEnv + LABRE_RING_USERS (D-595)
//   it: LABRE_STEP_LOG가 owner가 아니면 명단이 있어도 꺼져 있다
//   it: 명단 팀원의 발걸음은 저장소 쓰기를 부르고 명단 밖 학생은 0번이다
// describe: LABRE_TURN_TRACE는 넓히지 않는다 (D-595)
//   it: 명단·all이 있어도 팀원 턴은 turn_traces에 쓰지 않고 주인 턴만 쓴다
// describe: worker-env 허용 목록 (D-595)
//   it: LABRE_RING_USERS가 선택 목록에 있다
// describe: assembled worker + LABRE_RING_USERS (D-595)
//   it: 명단 팀원 요청에는 주인과 같은 principles 블록과 effort high가 실리고 명단 밖에는 없다

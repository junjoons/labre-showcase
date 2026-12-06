// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 27개
// describe: 나중에 다시 보기 부탁 판정 laterRecheckAsked
//   it: 부탁: %s
//   it: 부탁 아님: %s
//   it: 학생 글이 없으면(사건 턴) 아님
// describe: 장부 later 칸
//   it: 부탁을 연 메시지에 표시하고 파일에서 그대로 읽힌다
//   it: 옛 파일(칸 없음)은 그대로 읽히고, 부탁 메시지가 아닌 id는 버린다
// describe: checkTurnEnd: 나중에 다시 봐 달라고 했는데 장치가 없음
//   it: answered·asking_student로 끝내도 later_asked_without_follow
//   it: 장치가 있거나 표시가 없으면 통과(옛 호출 그대로)
//   it: 뒤에서 읽기만 도는 것(running)은 나중 다시 보기의 장치가 아니다
//   it: 약속도 장치 없이 했으면 약속 되돌림(D-180)이 먼저다
//   it: 되돌림 메모에 카드가 정한 한 줄이 실린다(약속 되돌림에 겹쳐도)
// describe: laterCoveredElsewhere
//   it: 다른 부탁의 켜진 다시 보기 과목이 학생 글에 있으면 덮였다
//   it: 과목 번호가 같은 부탁의 다시 보기면 덮였다
//   it: 다른 과목·다른 종류·꺼진 다시 보기는 덮지 않는다
// describe: (가) 부탁을 열 때 표시가 선다
//   it: 정한 때의 다시 보기 부탁은 그 학생 메시지 id가 later 칸에 선다
// describe: (나)(다) 정한 때에 다시 봐 달라는데 follow_up 없이 끝내는 학생 턴
//   it: 맡김과 follow_up이 같이 걸렸으면 되돌리지 않는다
//   it: 때를 말하지 않은 "찾아봐 줘"는 맡김만으로 통과
// describe: (마) 표시가 서지 않는 말은 되돌리지 않는다
// describe: (바) 사건 턴은 검사하지 않는다(D-173)
//   it: 맡긴 일 결과 턴에서 되물어도 turn_end 코드가 없다
// describe: (사) 이미 그 과목에 켜진 follow_up이 있으면 되돌리지 않는다
//   it: 같은 과목을 다시 정한 때에 봐 달라고 해도 켜진 다시 보기가 있으면 통과

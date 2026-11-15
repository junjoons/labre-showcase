// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 26개
// describe: 약속 판정 followPromised
//   it: 약속: %s
//   it: 약속 아님: %s
//   it: 글이 아닌 말풍선은 건너뛴다
//   it: 약속 문장만 빼고, 다 빠진 말풍선은 없앤다
// describe: checkTurnEnd: 약속했는데 장치가 없음
//   it: (나) answered·not_found인데 약속했고 도는 것이 없으면 promised_without_follow
//   it: (다) 약속이 없거나 follow_up·맡김이 돌면 통과
//   it: promised를 안 주면 지금과 같다(옛 호출)
//   it: 되돌림 메모에 카드가 정한 한 줄이 실린다
// describe: (나) 약속했는데 follow_up을 안 건 학생 턴
//   it: 한 번 되돌리고(그 reply는 보내지 않음) 메모를 받은 모델이 follow_up once를 걸면 그 약속을 보낸다
//   it: 되돌림 뒤에도 장치 없이 같은 약속이면 약속 문장을 빼고 보낸다(turn_end.promise_dropped)
//   it: 되돌림 뒤 말 없이 wait하면 약속 문장을 뺀 처음 말을 보낸다
//   it: 말이 약속뿐이면 빼면 침묵이라 그대로 보내고 기록에 남긴다(turn_end.promise_unbacked_sent)
//   it: 도구 없이 약속만 하고 끝내도(부탁 없음) 되돌린다
// describe: (다) 되돌리지 않는 턴
//   it: 약속 없이 묻기로 끝내면(올라오면 알려 드릴까요?) 되돌리지 않는다
//   it: 같은 턴에 follow_up을 먼저 걸었으면 되돌리지 않는다(once·until_found)
//   it: 맡긴 일이 돌면 "결과가 오면 알려 드릴게요"는 되돌리지 않는다
//   it: ask_state가 없으면 지금처럼 검사하지 않는다
// describe: (라) 사건 턴은 검사하지 않는다(D-173 사건 턴 제한 그대로)
//   it: 맡긴 일 결과 턴에서 장치 없는 약속을 해도 turn_end 코드가 없다
// describe: (마) 두 번째 부탁(다른 과목)도 따로 본다
//   it: 첫 부탁의 다시 보기가 켜져 있어도 새 부탁에 장치가 없으면 되돌린다
//   it: 새 부탁에 follow_up을 걸었으면 되돌리지 않는다

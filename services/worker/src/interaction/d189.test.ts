// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 32개
// describe: freshClaimed: 이번 차례에 새로 읽었다는 말
//   it: 주장: %s
//   it: 주장 아님: %s
//   it: 새로 읽기를 시도했다가 실패한 턴의 실패 말은 주장이 아니다(시도한 것은 맞다)
// describe: rewriteFreshClaims: 그 구절만 받아 둔 때 말로
//   it: 새로 읽었다는 꾸밈을 받아 둔 때 말로 바꾸고 나머지 글은 그대로
//   it: 받아 둔 때를 모르면 그 문장만 빼고, 다 빠진 말풍선은 없앤다
//   it: 주장이 없는 말풍선과 글이 아닌 말풍선은 그대로
// describe: (가) 모아 둔 글로 답하면서 새로 읽었다고 하는 학생 턴
//   it: 한 번 되돌린다: 안내에 받아 둔 지 몇 분 전인지와 새로 읽으려면 fresh [고치기 전 실패: 그대로 나감]
//   it: 되돌린 뒤에도 남으면 그 구절을 받아 둔 때 말로 바꿔 보낸다(답은 버리지 않음)
//   it: lms_open(받아 둔 글)으로 답해도 같다. lms_open 결과에 받아 둔 지 몇 분이 실린다
//   it: 실제로 새로 읽은 턴(lms_read read now)의 같은 말은 그대로 나간다
//   it: lms_search fresh(fresh_done) 턴의 같은 말도 그대로 나간다
//   it: 새로 읽기가 실패한 턴의 "방금 다시 읽어 봤는데 못 봤어요"는 되돌리지 않는다
// describe: (가) 사건 턴: 그 부탁의 읽기가 있으면 새로 읽은 것이다
//   it: 맡긴 일 결과 턴의 "방금 확인했어요"는 되돌리지 않는다
// describe: checkTurnEnd (D-189)
//   it: (가) 그 부탁에 켜진 follow_up이 있으면 answered의 근거다(unsupported 아님)
//   it: (가) 켜진 follow_up이 있으면 working도 통과(working_without_task 아님)
//   it: (나) 다른 부탁의 맡긴 일이 돌면 이번 턴 부탁의 working을 묻지 않는다
//   it: 바꾸지 않는 것: 켜진 follow_up이 있어도 not_found·약속 검사는 그대로
// describe: dueWakes·quietWake (D-189 가·라)
//   it: 켜진 follow_up이 있는 부탁은 넘겨져 있어도 nudge_followup을 세우지 않는다 [고치기 전 실패]
//   it: 올라오면 알림(until_found)이 켜진 부탁의 깨움은 새 글이 없으면 말하지 않는다. once는 지금처럼 말한다
// describe: (나) 올라오면 알려 달라는 부탁에 until_found만 걸고 답한 턴
//   it: 되돌리지 않고, 넘김도 적지 않으며, 이틀 뒤 nudge_followup으로 깨지 않는다 [고치기 전 실패: turn_end.nudge.unsupported·ask.handoff_after_nudge]
// describe: (나)(다) 맡긴 일이 도는 중 다른 것을 물은 턴
//   it: 이번 턴이 연 부탁이 따로 있으면 앞 부탁의 working을 이번 턴에 묻지 않는다 [고치기 전 실패: turn_end.nudge.working_without_task]
//   it: 같은 부탁에 맡긴 일이 이미 돌면 다른 말로 쓴 task_create도 already_running(새 일 없음)
// describe: (마) 깨움·결과 사건 글: 묻지 않은 걱정을 덧붙이지 않는다
//   it: 깨움 사건 글과 맡긴 일 결과 사건 글에 한 줄이 있다

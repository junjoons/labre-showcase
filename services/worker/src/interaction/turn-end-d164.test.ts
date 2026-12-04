// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 27개
// describe: (가) 도구 없이 묻기로 끝내려는 턴
//   it: 되돌림 1번: 그 reply는 보내지 않고 사실 메모를 붙여 다시 부르면 lms_read를 부른다
//   it: 다시 부른 응답이 말 없이 wait하면 보내지 않았던 말을 보낸다(침묵 없음)
// describe: (나) lms_read(공지) 0건 하나만 보고 못 찾았다고 끝내려는 턴
//   it: 되돌림, 메모에 본 곳(공지·게시판 0건)과 안 본 종류. 먼저 보낸 말풍선은 그대로
// describe: (다) 새로 읽은 결과가 물은 범위를 덮고 0건
//   it: 낱말 없이 공지를 방금 읽고 '없어요'(${state}) → 되돌리지 않음(없음이 답), 부탁은 답함
// describe: (라) 마감을 읽고 학생만 아는 것을 묻는 턴
//   it: 강의계획서(시험·시간표)를 읽고 공부 가능한 시간을 묻는 asking_student → 되돌리지 않음, 부탁은 학생 답 기다림
// describe: 두 번째도 넘기면·같은 부탁 세 번째
//   it: 되돌림 뒤 다시 not_found면 보내고 장부에 next=followup·남은 칸(ask.handoff_after_nudge)
//   it: 같은 부탁 세 번째 넘김(되돌림 2번 다 씀) → 되돌리지 않고 바로 보내며 남은 칸 기록
//   it: 한 턴에 되돌림은 1번: 되돌림 뒤 다른 상태로 또 넘겨도 다시 되돌리지 않는다
// describe: answered·working 검사
//   it: 근거 없이 점수를 말하는 answered → (출처 없는 숫자 다시 쓰기 뒤에도 그대로면) unsupported 되돌림, 사실 꼴이 없으면 통과
//   it: 도는 일 없이 working → working_without_task 되돌림, 맡긴 일이 돌면 통과
// describe: 검사하지 않는 턴
//   it: ask_state가 비면 지금처럼 보낸다(turn_end.no_state)
//   it: 모르는 상태 글은 칸이 없는 것으로 본다(말 글에서 읽지 않음)
//   it: 장부 자리가 없으면 검사도 사유 코드도 없다
//   it: D-137 다시 시도 턴(답이 경계로 모두 버려진 뒤 reply만 주는 한 번)은 검사하지 않는다
//   it: (바) 사건 턴(맡긴 일 결과)은 검사하지 않는다
// describe: 프롬프트와 도구 설명
//   it: SYSTEM <turn>에 한 줄(같은 부탁 턴의 마지막 reply에 상태)
// describe: 동의 제안이 나간 턴(D-338 7)
//   it: proposal_create(action)로 제안을 올린 턴의 asking_student는 되돌리지 않고 turn_end.pass.consent_offer
//   it: 제안이 안 나간 같은 턴은 지금처럼 되돌린다(proposal_create가 item을 못 풀어 거절)

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 24개
// describe: 번호 하나(D-126 1)
//   it: schedule 결과의 routine.ref는 자리 번호 하나이고 slot_ref·순번은 없다, say.when과 refs가 같이 온다
//   it: list·update·cancel 결과도 같은 자리 번호만 쓰고, 입력은 자리 번호와 옛 순번을 다 받는다
//   it: 없는 자리 번호는 not_found
// describe: 마감 기준 알림의 when(D-126 2)
//   it: 당일 시각·전날 시각·몇 분 전 모두 say.when이 코드 설명으로 채워진다
// describe: 과제 하나 지정 알림(D-126 3)
//   it: event_item_ref로 그 항목만, 회차 시각은 DB due_at과 offset으로 코드가 계산하고 마감이 바뀌면 따라간다
//   it: 울릴 때 알림 글의 과제 이름은 DB 행에서 온다(다른 같은 날 과제는 싣지 않는다)
//   it: 유효하지 않은 번호는 unknown_slot 사실 오류와 쓸 수 있는 번호, 저장하지 않는다
//   it: 마감이 지난 항목·제출한 항목·마감 없는 항목은 사유와 칸을 돌려주고 저장하지 않는다
//   it: 계산한 회차가 이미 지났으면 지난 시각 템플릿, 마감 뒤면 after_deadline, 마감 기준이 아니면 trigger_type 칸 오류
//   it: 빈 글 event_item_ref는 없는 것으로 읽는다(strict 빈 값)
//   it: 지정 알림의 event_item_types를 바꿔도 대상 항목은 유지된다
//   it: desiredRuns·itemMatches: item_id가 있으면 그 항목만, 키는 항목 단위
// describe: 거절 결과의 틀린 칸과 학생 말 후보(D-126 4)
//   it: 칸 낱말이 학생 글에 없어도 거절하지 않고 지켜보는 로그만 남긴다(D-467, 옛 slot_not_from_student)
//   it: invalid_end·invalid_input·unsupported에도 field가 온다
//   it: update의 시각이 학생 글에 없어도 거절하지 않고 바꾼다(D-467, 옛 slot_not_from_student)
//   it: studentWords는 학생 글에서 그대로 자른 말만, 칸에 맞는 말이 없으면 빈 목록
// describe: '이번 주만' 끝 값(D-126 4)
//   it: "%s"는 이번 주 일요일까지로 저장된다
// describe: 출처 관문 회귀(D-126 6)
//   it: 사건 턴은 지정 알림이어도 거부하고, 학생 턴의 근거 인용 없는 부탁은 거절하지 않는다(D-467)

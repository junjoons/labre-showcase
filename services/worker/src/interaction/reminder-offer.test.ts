// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 35개
// describe: reminder_offer 칸 받기(D-338 1·5)
//   it: 칸이 통과하면 제안 기록(o+5자, TTL 30분)이 달리고 마지막 말풍선으로 코드 템플릿 묻는 줄이 붙는다. 저장은 하지 않는다
//   it: 말풍선이 없는 reply로 칸만 와도(말풍선 하나는 필요) 마지막 줄이 묻는 줄이다. 반말이면 반말 템플릿
//   it: 제목이 학생 문구(custom_text)면 따옴표로 보이고, 지난 시각을 말한 once 제안은 만들지 않는다
//   it: 한 번(once) 제안의 만료는 min(만들고 30분, 울릴 때)다
//   it: JSON 글자로 감싸져 온 칸도 풀어서 받는다
//   it: 모델이 같은 질문을 말풍선에도 쓰면 그 줄을 떼고 코드 줄 하나만 남는다
// describe: reminder_offer 검증과 되돌림(D-338 3)
//   it: 학생 말에도 없고 아침·점심·저녁·밤도 아닌 시각은 거절되고 한 번 사실 결과로 다시 부른다. 고친 칸이 오면 제안이 된다
//   it: 날짜·끝·문구가 학생 말에 없으면 칸을 짚어 거절한다
//   it: 두 번째도 실패하면 제안 없이 말풍선만 보내고 로그만 남긴다
//   it: 다시 부른 모델이 말 없이 wait하면 처음 말풍선을 제안 없이 보낸다
//   it: 비밀 값이 title·custom_text에 있으면 거절한다(저장·로그·결과에 값이 없다)
//   it: 같은 이름의 켜진 알림이 방금 만들어졌으면 제안을 막고 similar_active를 돌려준다
//   it: op가 update·pause·cancel인데 대상 번호의 알림이 없으면 제안을 만들지 않는다(not_found, D-339 4)
// describe: reminder_offer 외부 글 출처 대조(D-338 4)
//   it: 이번 턴 LMS 글(_from_lms)과 8자 이상 겹치는 조각이 학생 말 없이 칸에 있으면 거절하고 reminder_offer.tainted를 남긴다
//   it: 학생이 직접 같은 말을 했으면 허용한다
//   it: history의 LMS 카드 글과 겹쳐도 거절한다
// describe: reminder_offer 사건 턴·도구 목록(D-338 4·7)
//   it: 사건 턴(학생 글 없음)에서는 칸을 버리고 로그만 남긴다
//   it: offer_routine은 도구 목록에서 사라지고 accept_offer는 남는다. reply 스키마에 reminder_offer 칸이 있다
// describe: 평문 알림 질문 대비(D-338 6)
//   it: 칸이 없고 말풍선이 알림 제안 질문 꼴이면 한 번 다시 불러 칸을 쓰게 한다(말풍선은 버리지 않는다)
//   it: 두 번째도 평문이면 그대로 보내고 bubble.flag.plain_reminder_offer 로그만 남긴다
//   it: 다시 부른 모델이 말 없이 wait해도 처음 말풍선을 보낸다
//   it: 이번 턴에 schedule_routine을 불렀으면(실제로 만들었으면) 다시 부르지 않는다
//   it: 알림 질문이 아닌 말(알려 드릴게요, 물음표 없음)은 건드리지 않는다
// describe: 턴 끝 연결(D-338 7)
//   it: asking_student와 함께 칸이 통과하면 되돌림·넘김이 없고 turn_end.pass.consent_offer를 남긴다
//   it: 칸이 거절된 두 번째 reply(제안 없음)는 asking_student 되돌림 그대로다
// describe: 알림 제안 지시문(D-355)
//   it: 마감 저장 뒤 제안 규칙: 알림이 아직 없고 거절·부탁이 없을 때만, 평문 약속은 쓰지 않는다
//   it: 불평·고민에는 도구 대신 칸, 있던 알림은 묻지 않고 지우지 않는다
//   it: update_routine·cancel_routine 설명과 deadline_add 설명

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 20개
// describe: (가) 사건 턴의 follow_up cancel은 거절하고 학생의 다시 보기는 켜진 채다
//   it: 깨움 턴(task_overdue): 다른 부탁의 다시 보기를 끄지 못한다
//   it: 맡긴 일 결과 턴(task_done): 같다
//   it: lms_read_done 턴: 같다
// describe: (나) 사건 턴의 ask_ref는 무시하고 그 사건이 묶인 부탁에만 건다
//   it: task_overdue 깨움에서 부탁 A를 가리켜도 A는 그대로이고 B에 걸린다
// describe: (다) 학생 턴의 follow_up 인자는 외부 글 대조를 지난다
//   it: 외부 글에만 있는 과목 글이면 args_from_untrusted_text로 거절하고 다시 보기를 걸지 않는다
//   it: 외부 글에만 있는 낱말(query)도 같다
//   it: 학생이 말한 낱말과 수강 과목 DB 이름은 외부 글에 있어도 통과한다
// describe: (라) 깨움 턴이 같은 부탁에 다음 다시 보기를 거는 것은 그대로다
//   it: recheck_due 턴에서 같은 부탁에 once를 다시 건다(ask_ref 없이도, 자기 부탁 ask_ref여도)
// describe: (마)(바) 깨움 푸시의 과목: 주입된 과목 글이 실리는 장면에서 실리지 않는다
//   it: task_overdue: 부탁의 follow_up 과목 칸에 주입 글이 있어도 푸시는 DB 이름이거나 과목 없음
//   it: read_restart: 뒤에서 읽던 lms_read 과목 칸에 주입 글이 있어도 같다
//   it: 과목 DB가 던지면 과목 없는 푸시가 나가고 wake.push_courses_failed가 남는다
// describe: 낮음 정리
//   it: (a) 꺾쇠·주소가 든 과목 글은 거절한다(말없이 전 과목으로 넓히지 않는다)
//   it: (b) 깨움 읽기 전에 깨움 수를 먼저 적는다(읽는 중 죽어도 재시작 때 같은 읽기를 되풀이하지 않게)
//   it: (c) 알림 길 공지(noticeFollow)도 부탁당 깨움 상한을 지난다

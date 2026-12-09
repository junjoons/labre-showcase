// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 14개
// describe: D-627 도착 차례(lms_read_done)
//   it: 학생 부탁에 묶인 도착 차례는 ask.starter_* 코드를 남기지 않고 평소대로 말한다
//   it: 장부에 origin system으로 써 둔 부탁에 묶인 도착 차례는 ask.starter_system 한 줄
//   it: 모르는 값(robot)은 system으로 읽혀 ask.starter_system 한 줄
//   it: origin 칸이 없는 옛 장부의 부탁은 ask.starter_unknown 한 줄(student로 읽지 않는다)
//   it: 장부 읽기가 실패하면(동의 확인이 던짐) ask.starter_unknown 한 줄이고 차례는 평소대로 끝난다
//   it: 도착분 묶기(exp.arrivals) 길에서도 같은 값이 흐른다
//   it: 도착분 묶기 길의 학생 부탁은 코드를 남기지 않는다
// describe: D-627 깨움 차례(ask_wake)
//   it: 학생 부탁의 깨움은 코드가 없다
//   it: system 부탁의 깨움은 ask.starter_system 한 줄
//   it: 칸 없는 옛 부탁의 깨움은 ask.starter_unknown 한 줄
// describe: D-627 부탁이 안 묶인 사건 차례
//   it: 먼저 알리기(lms_new)는 코드가 없다

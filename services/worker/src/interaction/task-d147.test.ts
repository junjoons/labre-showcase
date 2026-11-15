// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 21개
// describe: 공지 도구 숨기기 (D-147 1 → D-184)
//   it: 저장소를 넘기지 않으면 lms_search가 도구 목록에 없고 notices_search는 늘 없다
//   it: 저장소를 넘기면 lms_search가 도구 목록에 있다
//   it: 옛 기록이 지운 도구를 불러도 unknown_tool만 받고 카드는 없다
// describe: 0건 빈 카드 금지 (D-147 3)
//   it: lms_search 0건이면 count: 0과 본 곳만 모델에 주고 목록·카드 말풍선은 올리지 않는다
//   it: 찾은 글이 있어도 카드는 올리지 않고 모델 말로만 나간다(lms_read와 같다)
// describe: task_create 설명과 입력 (D-147 4)
//   it: 새 설명: 마감·출결은 전용 도구, 그 밖 LMS는 직접, done_when과 한·영 낱말, 도는 중이면 이어서 답함
// describe: 목표에 학생 말과 끝 조건 (D-147 5)
//   it: 첫 줄은 모델 goal 그대로, 뒤에 끝 조건과 학생 말(주소 뺌)이 붙는다
//   it: done_when이 없어도 맡긴다(끝 줄 없음)
//   it: 같은 부탁의 바로 앞 학생 메시지도 학생 말에 들어간다
//   it: 학생 말은 합쳐 300자 이하이고 이번 메시지가 먼저 자리를 차지한다
//   it: 긴 모델 goal과 끝 조건과 학생 말이 모두 있어도 들어간다
//   it: 비밀번호 모양이 합친 목표(끝 조건)에 있으면 행도 안내도 없이 거절한다
//   it: done_when이 200자를 넘으면 invalid_input이다
//   it: 같은 일 비교는 모델 goal 부분만 쓴다(학생 말이 달라도 같은 일이면 거절)
// describe: 같은 일이 도는 중이면 사실을 준다 (D-147 6)
//   it: already_running에 result_returns_here와 시작한 지 몇 분을 더하고 새 행은 만들지 않는다
//   it: 끝난 일(recently_finished)에는 result_returns_here가 없다

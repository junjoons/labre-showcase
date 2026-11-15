// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 33개
// describe: lms-read 경로와 요청 상한
//   it: 즐겨찾기 과목 목록 뒤 (과목 × 종류) readPath GET만 보내고 모두 관문 허용 경로다
//   it: 한 번에 요청 ${LMS_READ_MAX_REQUESTS}개 이하: 넘는 칸은 읽지 않고 notRead(over_limit)
//   it: 과목을 물으면 줄임말을 맞춘 과목만 읽는다. 맞는 과목이 없으면 과목 목록만 읽고 asked는 빈 배열
//   it: 한 칸이 404면 그 칸만 notRead(read_failed), 나머지는 읽는다
//   it: 열린 종류가 없으면 던진다(닫힌 종류는 거른다)
// describe: lms-read 10분 재사용
//   it: 학생·과목·종류마다 10분 안이면 세션을 열지 않고 cached, fresh면 다시 읽는다
//   it: 없는 칸만 새로 읽고 있는 칸은 cached로 같이 준다. 10분이 지나면 다시 읽는다
//   it: 다른 학생의 재사용 자료는 쓰지 않는다
//   it: 진행 중인 같은 읽기는 하나로 합친다
// describe: lms-read 받은 편지함(D-151 과목 필터 문제)
//   it: 과목 필터 없는 받은 편지함 한 쪽을 한 번 읽고 과목은 코드가 거른다(과목 id·과목 문맥 이름)
//   it: 과목을 정하지 않으면 최근 ${MESSAGE_RECENT_DAYS}일 메시지를 과목 문맥과 함께 준다
// describe: lms-read 로그인·큐·관문
//   it: 로그인 풀림이면 무인 재로그인 한 번 뒤 다시 읽는다
//   it: 재로그인을 못 하면 login_required_<이유>로 던지고, 간격 안이면 cooldown
//   it: 401 응답도 로그인 풀림으로 본다
//   it: 관문 멈춤(FreshAttendanceError)은 칸 실패로 삼키지 않고 그대로 던진다
//   it: 학생별 큐에서 상한보다 오래 기다렸으면 세션을 열지 않는다
//   it: 로그에는 사유 코드와 숫자만(제목·본문 없음)
// describe: lms-read 게시판(D-160)
//   it: Canvas 칸 뒤에 도구 9 런치 한 번, 과목마다 묶음 → 글 수 0이 아닌 게시판 글 목록 → 본문 없는 글만 한 건. 모두 관문 허용 경로이고 view_count는 없다
//   it: 게시판 칸이 모두 재사용 안이면 런치하지 않는다. fresh면 다시 런치한다
//   it: 게시판 요청은 Canvas 상한과 따로 ${LMS_BOARD_MAX_REQUESTS}개 이하(런치 포함): 넘는 칸은 over_limit, Canvas 칸은 그대로 읽는다
//   it: 런치가 실패하면 게시판 칸은 모두 read_failed, Canvas 칸은 그대로. 401 런치는 로그인 풀림으로 던진다
//   it: LearningX 401·404는 그 칸만 read_failed(Canvas 로그인 풀림 아님), 403은 읽기 전체를 멈춘다
//   it: 글 한 건만 못 읽으면 목록의 제목만 담고 칸은 읽음으로 센다
// describe: 저장소 배선(D-182)
//   it: 받은 칸마다 과목 id·문서·다 읽었는지를 onRead로 넘기고, 결과 모양은 그대로다
//   it: 저장 실패는 사유 코드만 남기고 결과를 막지 않는다
//   it: limits를 주면 그 요청 상한을 쓴다(수집 회차). 넘는 칸은 over_limit
//   it: 게시판 칸은 첫 쪽만이라 complete가 아니다

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 34개
// describe: 대본 바꾸기(task-faults)
//   it: 부분 결과·못 읽음·로그인 만료는 기존 TaskScript 모양이다
//   it: steps·seconds를 대본 칸으로 정한다(없으면 어젯밤 규모 27단계 74초)
//   it: target: task:글은 맡긴 일 글에 든 작업, task·*·task:는 첫 웹 작업
//   it: 확장점을 안 쓰는 대본 실행 담당은 그대로다(고장 정보 키가 없다)
// describe: D-420 대본 없는 맡김의 기본 결과가 문항 세계와 맞는다(고장 없음)
//   it: 과목H 첨부 공지가 있는 세계에서 첨부 확인을 맡기면 못 찾음이 아니라 found이고 확인한 곳이 채워진다
//   it: 해당 자료가 없는 과목·종류는 못 찾음 그대로다
// describe: ① task_repeat_stall: 반복 멈춤
//   it: 작업 행과 결과 카드 줄을 만들고 기록에 stallReason과 단계 수가 남는다
//   it: stallReason·steps·seconds를 문항 대본 칸으로 정한다
//   it: target이 안 맞는 일에는 걸리지 않는다(기존 못 찾음 길)
//   it: target이 task면 그 장면의 첫 웹 작업에 건다
// describe: ② ③ 부분 결과와 못 읽음
//   it: task_blind_external: 결과에 못 본 곳 목록(not_checked)이 있다
//   it: task_partial: found 일부와 checked·not_checked
//   it: 문항 대본 칸(found·not_checked)을 따른다
// describe: ④ task_login_midway: 작업 도중 로그인 만료
//   it: 일부 단계 뒤 기존 login_required 실패 길(넘겨받기 사건)로 이어진다
// describe: ⑤ turn_exception_once: 턴 예외 1회와 자동 재시도
//   it: 그 턴에서 한 번만 던지고 다음 호출은 정상이며 codes에 재시도 사유 코드가 남는다
//   it: 둘째 학생 턴을 겨냥하면 첫 턴은 정상이다
//   it: 겨냥한 턴이 돌지 않으면 켜지지 않고 notes에 미연결 사유가 남는다
// describe: ⑥ 기존 장면은 그대로
//   it: 고장 칸이 없으면 대본 실행 담당에 확장점이 없고 기록에 새 키가 없다
//   it: LMS 쪽 고장만 있는 문항은 웹 작업 확장점·턴 훅을 만들지 않는다
// describe: ⑦ 실제 러너 보고 경로
//   it: 결과가 tidyReport와 finishTask를 지난다(학번 같은 긴 숫자는 보고 경로가 가린다)
//   it: 고장이 없는 작업은 finishTask를 부르지 않는다(기존 길)
// describe: ⑧ 연결 목록·보고·schema.ts
//   it: 열넷 중 연결 안 된 종류가 없고 두 목록(schema·faults)이 같다
//   it: --plan의 unwired_faults에서 다섯 종류가 빠진다
//   it: faultProfile 비율은 씨앗 결정적이다(같은 문항·회차는 같은 결과)
//   it: schema.ts(기존 장면 형식)에서 지운 줄은 선택 칸을 넓히는 줄(vault·variant 열거)과 주석뿐이다(D-601: 새 칸·값을 더하는 것만 허락)

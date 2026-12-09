// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 18개
// describe: 원칙판 도구 설명
//   it: 모든 도구에 설명이 있고 도구 이름 집합이 INTERACTION_TOOLS와 같다
//   it: 어디에도 판단·순서·장면 문장이 없다
//   it: task_create는 읽히지 않는 종류와 사건 차례 제약을 사실로 남긴다
//   it: 능력 제약은 남는다: 로그인 필요·승인 카드·하루 상한
//   it: task_create는 읽히지 않는 종류 뒤에 바로 맡긴다는 행동 한 문장을 싣고 되넘김 판단 문장이 없다(D-499)
//   it: 학교 계정 능력 사실과 받아 둔 자료 사실을 plain 판에 싣는다(D-499)
//   it: 지금 설명보다 짧다
// describe: deadline_add 상세 칸 설명(D-633)
//   it: 원칙판 설명에 where·scope·bring의 뜻·출처·비우기·날짜 금지·보이는 곳·dropped를 사실로 싣는다
//   it: 링 밖(꺼진) deadline_add는 칸도 설명 문장도 없다
// describe: 켜진 요청의 도구
//   it: 설명만 바뀌고 이름·순서·입력 스키마(strict·cache 표시 포함)는 같다(의도한 변경: accept_offer time_local, deadlines_list from·to, deadline_add where·scope·bring)
//   it: 켜진 요청의 설명은 plain 판과 같다(reply·wait 포함)
//   it: 꺼진 요청(없음·빈 객체·principles false)의 도구는 서로 글자까지 같다
// describe: request_school_login 원칙판(D-600 대화 계정 카드 스위치)
//   it: 켜짐 판은 목록 사이트를 말하고 판단 문장이 없으며 계정 정보를 대화로 받지 않는다는 사실은 남는다
//   it: 스위치와 원칙판이 함께 켜지면 그 판을 보내고, 스위치만 꺼지면 지금 plain 판이다

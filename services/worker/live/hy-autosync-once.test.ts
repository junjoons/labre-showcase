// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 9개
// describe: parseArgs
//   it: 인자가 없으면 LABRE_SELF_USER_ID를 쓰도록 빈 값
//   it: --user <uuid>만 받는다
// describe: describeSlot
//   it: 살아 있는 세션: 로그인 없이 동기화 개수
//   it: 만료 → 로그인 → 동기화, 잠금 알림, 건너뜀 이유는 코드만
//   it: 출력에는 id·주소가 없다
// describe: describeItems (D-73)
//   it: 종류·완료별 개수만 싣는다(제목·날짜·주소 없음)

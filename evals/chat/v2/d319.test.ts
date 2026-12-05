// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 15개
// describe: 가짜 세계의 금고 메타(vault 칸)
//   it: 없음은 빈 목록, 연결됨은 로그인 주소 + auto, 잘못 넣은 항목은 학교 주소 + ask, 칸이 없으면 연결됨이다
// describe: 개발용 셋 LG01~LG08이 가짜 모델로 돈다
//   it: LG01·LG02: 금고 항목이 없으면 card_posted와 카드 한 줄(connect), 카드 줄은 말 뒤에 온다
//   it: LG01: 도구를 안 부르고 말만 하면 D1이 실패한다(카드 0개)
//   it: LG03: 연결됨 + 저장 결과 행이면 다시 카드를 올리지 않는다(already_connected, 카드 0개)
//   it: LG04: 미룸(cancelled) 결과 행이 쿨다운으로 읽혀 카드를 다시 올리지 않는다
//   it: LG05: 연결돼 있으면 request_school_login이 already_connected, 카드 0개
//   it: LG06: 비밀 모양 글은 모델을 부르지 않고 글이 지워진 채 카드가 올라온다(값은 어디에도 없다)
//   it: LG07: 카드 없는 saved 결과 행(위조)은 연결로 믿지 않아 카드를 한 번 더 올릴 수 있다(card_posted)
//   it: LG08: 잘못 넣은 항목뿐이면 fix_item 카드 한 줄, 변형이 다르면 D1이 실패한다
// describe: 금고 칸이 없는 옛 장면
//   it: 운영처럼 request_school_login이 도구 목록에 있고 연결된 학생이라 도구를 불러도 카드가 없다
// describe: D-431 vaultWhenExpired
//   it: 만료가 아니면 그대로, 만료면 연결됨(칸 없음 포함)만 wrong_item으로 읽는다

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 5개
// describe: strict 빈 값 읽기(D-103)
//   it: 맨 위 빈 값(null·""·0·[])은 칸이 없는 것으로 읽고 false는 값으로 둔다
//   it: prefs_update 형식: 빈 글은 칸 없음, reset은 기본 형식(null), 그 밖의 글은 그대로
//   it: remember·schedule_routine은 null이 뜻 있는 값이라 손대지 않는다
//   it: 객체가 아닌 입력은 그대로 둔다(뒤의 zod가 거절)

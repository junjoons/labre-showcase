// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 26개
// describe: tester-window 상수
//   it: 환경 변수 이름과 기본·상한 상수를 내보낸다
// describe: (가) 서울 월요일 0시 주 경계와 reopensAt
//   it: 일요일 23:59:59 KST와 월요일 직전 1ms는 앞 주, 월요일 00:00:00 KST는 새 주다
//   it: 같은 순간을 UTC 표기로 줘도 서울 기준으로 같은 주와 reopensAt을 돌려준다
// describe: (나) 끝 시각(LABRE_TESTER_UNTIL)
//   it: 23:59:59+09:00은 그 초가 끝나는 다음 날 00:00:00+09:00부터 ended true다
//   it: Z 표기와 소수초가 붙은 같은 시각도 초 단위 내림 + 1000ms로 같다
//   it: 오프셋 없음·날짜만·없는 날짜·쓰레기 값은 closed와 limits.tester_until_bad를 내며 늘 ended true다
//   it: UNTIL이 없거나 공백이면 endsAtMs undefined이고 ended는 늘 false다
// describe: (다) capReopensBeforeEnd
//   it: 끝이 12/15 23:59:59일 때 12/09는 다음 월요일(12/14)이 끝 앞이라 true, 12/15는 다음 월요일(12/21)이 끝 뒤라 false다
// describe: (라) 사람별 올림(LABRE_TESTER_WEEKLY_USD_OVERRIDES)
//   it: 지정한 두 사람만 2·3을 받고 나머지는 기본 1을 받으며 대문자 uuid도 소문자로 맞춘다
//   it: 0과 MAX_TESTER_OVERRIDE_USD(20), 소수 금액을 허용한다
//   it: 잘못된 항목·중복·주인 uuid를 각 규칙대로 처리하고 올바른 항목은 살리며 codes에 uuid나 금액을 싣지 않는다
// describe: (마) 주간 방식 꺼짐과 LABRE_TESTER_WEEKLY_USD 값 검증
//   it: LABRE_TESTER_WEEKLY_USD가 없거나 공백이면 config와 testerWindowFor 모두 undefined다
//   it: 값이 abc·-1이면 기본 1과 limits.tester_weekly_bad를 낸다
//   it: 값이 2.5면 2.5를 쓴다
// describe: (바) 주인 id는 주간 방식이 아니다
//   it: ownerId로 testerWindowFor를 부르면 undefined를 돌려준다
//   it: LABRE_SELF_USER_ID가 비어 있으면 ownerId는 undefined다
// describe: (사) 시작일(LABRE_TESTER_SINCE)
//   it: sinceDay가 weekKey보다 크면 fromDay는 sinceDay, 작으면 weekKey다
//   it: 잘못된 SINCE는 무시하고 limits.tester_since_bad를 낸다

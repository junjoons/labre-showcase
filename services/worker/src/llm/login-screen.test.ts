// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 11개
// describe: 로그인 뒤 중간 화면 판단 어댑터(D-648)
//   it: (가) 모델이 입력에 있는 ref의 click과 why를 돌려주면 그대로 결정한다
//   it: (가-2) D-649: 이미 LMS에 도착했다는 done은 why가 already_at_lms일 때만 받고 ref는 버린다
//   it: (가-3) D-649: already_at_lms는 done에서만 쓰인다. done이 다른 why를 달았거나 다른 action이 already_at_lms를 달면 FALLBACK이다
//   it: (나) 잘못된 응답(없는 ref·enum 밖 why·click에 ref 없음·빈 응답·여러 항목·자유 글·다른 키)은 모두 FALLBACK_DECISION이다
//   it: (나-2) handoff·stop 결정에 ref가 들어오면 ref를 버린다
//   it: (다) 호출이 던지거나 시간 제한을 넘기면 던지지 않고 FALLBACK_DECISION을 돌려준다
//   it: (라) 요청 모양: 모델·구조화 출력·page_data·textbox 값 칸 없음·시스템 프롬프트 규칙과 모든 why 코드
//   it: (라-2) D-649 시스템 프롬프트: 로그인된 LMS는 모달이 떠도 done, 공지 속 접근 제한은 학교 차단이 아님, state는 참고값, 도착은 코드가 확인한다. 기존 문장은 그대로
//   it: (마) onUsage가 호출 한 번에 한 번 불린다
//   it: (바) createAnthropicLoginScreen: 키 없음·LABRE_LOGIN_ASSIST=0이면 undefined, 키 있으면 어댑터

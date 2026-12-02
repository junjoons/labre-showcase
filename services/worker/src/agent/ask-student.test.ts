// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 14개
// describe: ask_student 도구 (D-280 1·3)
//   it: 사유 넷이 넘겨받기 사유로 바뀌고 브라우저 행동은 없다
//   it: 자유 글·페이지 글 인자는 받지 않는다: enum 밖, 키 더함, 빈 입력은 error이고 한도도 쓰지 않는다
//   it: 3번째 호출은 실행하지 않고 error ask_limit이다
//   it: 구글 검색 자기 화면(www.google.com·google.com)에서는 넘기지 않고 not_here다. 한도도 쓰지 않는다
//   it: 구글 검색이 아닌 구글 사이트(계정 로그인)는 넘긴다: 정책 captchaDecision과 같은 호스트 판정
//   it: 도구 정의는 reason enum 하나만 받는다
//   it: 넘겨받기 행 요약은 사유의 고정 문장이고 주소의 쿼리는 싣지 않는다
// describe: ask_student와 루프 (D-280 2·3 나)
//   it: 내놓으면 지시문에 언제 쓰는지 두세 줄이 붙고, D-264 줄(학교 주소·구글 캡차)은 그대로다
//   it: 내놓지 않으면 지시문에 ask_student가 없다
//   it: ask_student(login_needed) → needs_human, 사유 login, 브라우저 행동 0, 단계 기록은 needs_human
//   it: 학생이 끝내면(handled) 모델은 처리됐다는 결과를 받고 이어 간다
//   it: 스킬 복구 모드에는 도구도 지시문도 내놓지 않고, 그래도 부르면 실행하지 않는다

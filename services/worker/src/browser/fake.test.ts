// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 8개
// describe: isSameOriginPath
//   it: "/"로 시작하는 같은 origin 경로만 받는다
//   it: '//x'·'http://x'·'x'·역슬래시·공백·제어 문자·빈 글·너무 긴 글·글이 아닌 값은 거절한다
// describe: createFakeBrowser의 sameOriginGet
//   it: 선택 인자가 없으면 메서드가 없다(어댑터가 안 만든 것과 같다)
//   it: 시험이 응답을 정하고 지금 주소를 받으며, 읽은 경로가 gets에 쌓이고 화면·주소는 그대로다
//   it: 잘못된 경로는 던지고 응답을 정하는 함수도 부르지 않는다
//   it: 본문은 앞 ${SAME_ORIGIN_BODY_CHARS}자까지만 돌려준다

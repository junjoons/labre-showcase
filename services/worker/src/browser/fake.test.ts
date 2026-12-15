// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 12개
// describe: isSameOriginPath
//   it: "/"로 시작하는 같은 origin 경로만 받는다
//   it: '//x'·'http://x'·'x'·역슬래시·공백·제어 문자·빈 글·너무 긴 글·글이 아닌 값은 거절한다
// describe: createFakeBrowser의 sameOriginGet
//   it: 선택 인자가 없으면 메서드가 없다(어댑터가 안 만든 것과 같다)
//   it: 시험이 응답을 정하고 지금 주소를 받으며, 읽은 경로가 gets에 쌓이고 화면·주소는 그대로다
//   it: 잘못된 경로는 던지고 응답을 정하는 함수도 부르지 않는다
//   it: 본문은 앞 ${SAME_ORIGIN_BODY_CHARS}자까지만 돌려준다
// describe: createFakeBrowser의 좌표 조회 refAt·clickAt (D-652)
//   it: 맨 위(뒤에 있는) 칸의 ref를 돌려준다
//   it: 화면 밖, 숫자가 아닌 값, 틀 안, 트리에 없는 노드, 배치가 없는 화면은 null이다
//   it: 누르는 순간 맨 위가 ref와 같을 때만 누르고 눌린 좌표를 쌓는다. 링크면 이동한다

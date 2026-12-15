// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 67개
// describe: 세션 생성 요청
//   it: labre_user 태그와 학생별 프로필을 붙인다
//   it: 예약 스킬은 화면 없는 모드다
//   it: G-05: 비밀번호 저장과 자동 완성을 끈다
//   it: 프록시는 주어질 때만 싣고 사용자 없이는 만들지 않는다
// describe: KernelClient
//   it: 세션을 만들 때 조립한 요청을 보내고 주소를 돌려준다
//   it: 응답이 이상하거나 실패하면 키와 본문 없이 던진다
//   it: 세션을 지운다
//   it: 이미 없는 세션을 지워도 성공이다(재실행 안전)
//   it: 세션 삭제가 404 말고 실패하면 던진다
//   it: 학생의 활성 세션을 태그로 찾는다
//   it: 필터가 무시돼 남의 세션이 와도 돌려주지 않는다
//   it: 세션 목록이 이상하면 빈 목록이 아니라 던진다
//   it: 사용자 없이는 세션을 찾거나 프로필을 지우지 않는다
//   it: 세션을 만들 때 쓴 이름의 프로필을 지운다
//   it: 이미 없는 프로필을 지워도 성공이고, 다른 실패는 던진다
//   it: LABRE_KERNEL_API_KEY가 없으면 undefined(가짜로 돌아간다)
// describe: 접근성 트리 변환
//   it: ref는 backendNodeId 십진 문자열이고 무시된 노드는 건너뛴다
//   it: 링크의 http·https url 속성만 navigatesTo로 옮긴다(D-109 이동 제한이 링크 클릭을 판정한다)
//   it: 체크박스의 checked 속성이 true·false일 때만 checked로 옮긴다(D-646 화면 읽기 요약). 다른 역할·mixed·없음은 싣지 않는다
// describe: createKernelBrowser
// describe: iframe 주소
//   it: iframe 노드에만 물어 src를 싣고, 묻지 못한 iframe은 주소 없이 둔다
//   it: 에이전트가 받는 브라우저에는 세션이나 프로필을 지우는 동작이 없다
// describe: 대화상자 (D-15)
//   it: 뜬 대화상자를 모아 한 번만 꺼내 주고, 모르는 종류는 alert로 본다
//   it: 꺼내지 않으면 최근 10개만 남긴다
//   it: 대화상자 문구는 페이지 읽기와 CDP 호출에 섞이지 않는다
//   it: 이동과 스크린샷은 페이지로, url은 페이지에서 읽는다
//   it: 클릭은 칸 중앙을 마우스로 누른다
//   it: 입력은 칸에 포커스한 뒤 insertText로 보낸다
//   it: form_input은 값을 문자열 인자로 넘긴다
//   it: 스크롤은 방향과 양을 휠로 바꾼다
//   it: 파일 입력 칸만 표시해 올리고, 끝나면 표시를 지운다
//   it: 파일 입력이 아닌 칸은 올리지 않는다
//   it: 숫자가 아닌 ref는 CDP에 보내지 않고, 실패 메시지에 입력을 싣지 않는다
// describe: 같은 origin 한 번 읽기 sameOriginGet (D-649)
//   it: Runtime.evaluate로 fetch 한 번(awaitPromise·returnByValue)만 보내고 화면·주소는 건드리지 않는다
//   it: 식에서 본문을 앞 4000자로 자르고, 어댑터도 한 번 더 자른다
//   it: '//x'·'http://x'·'x'·역슬래시·공백·제어 문자·빈 글·너무 긴 글은 CDP에 보내지 않고 던진다
//   it: 페이지 오류·잘못된 모양의 값은 고정 문장으로 던지고 본문·오류 글을 싣지 않는다
// describe: 언어와 시간대
//   it: ko-KR과 Asia/Seoul을 CDP로 맞추고 지문은 건드리지 않는다
//   it: 하나가 실패해도 나머지를 계속한다
// describe: 이동 상태
//   it: 이동 응답의 상태를 lastStatus로 보여 주고 다음 이동 전에 지운다
// describe: 라이브 뷰 주소
//   it: 조작 주소는 그대로, 보기 주소는 readOnly=true를 붙인다
//   it: readOnly=false가 붙어 와도 보기 주소는 읽기 전용이다
//   it: https 주소가 아니면 주소를 쓰지 않는다
// describe: 좌표 클릭 refAt·clickAt (D-652)
// describe: refAt
//   it: 브라우저가 가리키는 맨 위 노드를 트리의 ref로 돌려준다(정수 좌표, pointer-events를 따른다)
//   it: 요소가 없는 자리(CDP 오류)·무시된 노드·트리에 없는 노드는 null이고 조상으로 바꾸지 않는다
//   it: 안쪽 틀(iframe) 문서 안이거나 틀을 알 수 없으면 null이다(분류할 수 없다)
//   it: 모양이 이상한 노드 id %j는 null이다
//   it: 화면 밖·숫자가 아닌 좌표 %j,%j는 CDP에 보내지 않고 null이다
//   it: 트리를 못 읽으면 고정 문장으로 던진다
// describe: clickAt
//   it: 마우스를 옮기고 맨 위 요소를 다시 확인한 뒤 그 좌표를 누른다
//   it: 누르는 순간 그 좌표의 요소가 분류한 요소와 다르면 누르지 않고 false다(클릭재킹)
//   it: 그 자리에 요소가 없어졌거나 틀 안으로 바뀌어도 누르지 않는다
//   it: 화면 밖·숫자가 아닌 좌표는 아무것도 보내지 않고 false다
//   it: 숫자가 아닌 ref는 CDP에 보내지 않고 던진다
//   it: CDP가 실패하면 입력이 든 메시지 없이 고정 문장으로 던진다

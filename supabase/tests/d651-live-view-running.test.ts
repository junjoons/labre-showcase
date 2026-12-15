// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 17개
// describe: handoff_live_view (052): 작업 중 보기
//   it: running에서 view는 보기 주소이고 control은 null이다
//   it: waiting_approval에서도 view는 주소이고 control은 null이다
//   it: waiting_human에서는 view·control 둘 다 돌려준다
//   it: done·failed·cancelled·queued에서는 둘 다 null이다
//   it: control은 waiting_human 말고는 어떤 상태에서도 돌려주지 않는다
//   it: 그 밖의 모드 값은 null이다(대소문자·빈 값 포함)
//   it: 남의 작업은 running이어도 null이다
//   it: 행 주인과 작업 주인이 다르면 어느 쪽에게도 돌려주지 않는다
//   it: 만료되면 running에서도 null이다
//   it: 보기 전용 주소가 없는 행은 running에서 view가 null이다(조작 주소로 대신하지 않는다)
//   it: 행이 없으면 running에서도 null이다
//   it: 상태가 바뀌면 같은 행이 바로 따라간다(running → waiting_human → done)
//   it: anon은 호출하지 못하고 학생은 표를 직접 읽지 못한다
//   it: security definer, search_path 고정, 실행 권한은 authenticated에만 있다
//   it: 표 구조는 그대로다: control_url·expires_at은 비울 수 없고 view_url만 비울 수 있다
//   it: 다시 돌려도 되고 Realtime publication에 넣지 않는다

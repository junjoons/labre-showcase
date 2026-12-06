// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 42개
// describe: remember(D-57)
//   it: 근거 문구가 이번 턴 학생 글에 있으면 저장하고 JSON 결과만 준다. 대화방에 "기억했어요" 카드를 올리지 않는다(D-77)
//   it: 근거 확인은 낱말이 아니라 인용이다: "기억해·앞으로·다음부터"가 없는 불만도 인용이 있으면 저장한다
// describe: 인용이 앞선 학생 메시지에 있을 때(D-77 검사 경로)
//   it: 앞선 학생 메시지에 그대로 있으면 저장하고 근거는 그 메시지 id다
//   it: 직접 부탁(asked:true)은 어느 학생 메시지에도 인용이 없어도 거절하지 않고 이번 메시지를 근거로 저장한다(D-467, 도구 결과·LMS 글은 학생 메시지 목록에 오지 않는다)
//   it: 말없는 저장(asked:false)은 앞선 메시지에도 인용이 없으면 quote_not_found로 거절한다
//   it: 사건 턴(학생 글 없음)은 앞선 학생 메시지가 있어도 저장하지 않는다
//   it: 앞선 메시지도 저장 전에 비밀·민감 검사를 지난다
//   it: 말없이 저장(asked:false·없음)은 인용이 앞선 메시지에만 있으면 quote_not_found(D-102)
//   it: 이번 턴 글에 있으면 이번 턴 메시지를 근거로 쓴다(앞선 것보다 먼저)
// describe: 인용 대조(D-84): 짧은 인용 거절, 앞뒤 기호 정리
//   it: '확인해줘'에서 '해줘'만 인용해 다른 내용을 저장하려 하면 quote_too_short
//   it: 메시지가 '짧게'뿐이면 통째 인용 '짧게'는 통과한다(끝 기호가 붙어도)
//   it: 긴 메시지는 공백 뺀 6자 미만 인용을 거절하고 6자 이상은 통과한다
//   it: 인용 앞뒤의 따옴표·괄호·끝 문장부호·공백은 떼고, 안쪽 공백은 정리해서 대조한다
//   it: 기호만 남는 인용은 저장하지 않고, 퍼지 대조는 없다(한 글자 달라도 quote_not_found)
//   it: 이번 턴 글에는 짧은 인용만 되고 앞선 메시지에 통째로 있으면 그 메시지를 근거로 쓴다
//   it: 루틴·조용한 기억이 쓰는 quoteInStudent는 그대로다(기호 정리 없음)
//   it: 같은 slot·scope를 다시 저장하면 코드가 이전 것을 대체한다
//   it: 도구 결과·LMS 글에서 온 문구(학생 글에 없음)와 사건 턴은 quote_not_found
// describe: asked:true 인용 열림(D-467)과 넓힌 외부 글 판정(D-469)
//   it: 외부 글 판정이 없는 턴의 규칙이 아닌 직접 부탁은 어긋난 인용도 열려 저장된다(1회차)
//   it: 넓힌 판정(externalContext)이 참이면 어긋난 인용은 거절된다
//   it: 넓힌 판정이 참이어도 학생이 한 말을 인용하면 저장된다
//   it: kind rule(W2)은 외부 글 판정과 상관없이 어긋난 인용이면 거절된다
//   it: "앞으로 ~해" 모양: 학생이 안 한 말은 quote_not_found, 학생이 한 권한 규칙은 permission_blocked로 거절된다(수락 ④)
//   it: 직접 부탁(asked: true)의 민감·비밀·권한은 저장 없이 약속 없는 템플릿 한 문장, 값은 되풀이하지 않는다
//   it: 말없는 저장(asked: false·없음)의 민감·비밀·권한은 템플릿 없이 ok:false·said_to_student:false만(D-103)
//   it: 설정 slot(format·reply_tone)만 better_as_setting으로 돌린다(D-131: 본문·인용 낱말 식 없음)
//   it: 불만 속 선호는 본문·인용에 마감·보여 같은 낱말이 있어도 저장한다(U07, D-131)
//   it: 잊은 slot은 suppressed, 날짜가 든 본문과 모르는 키는 invalid_input, 한 턴 상한은 limit
//   it: until은 서울 기준 오늘·이번 주·학기 끝
// describe: forget·list_memories(D-57)
//   it: forget은 바로 지우고 되돌리기 카드, all은 확인이 필요하다
//   it: list_memories는 최대 30개, 종류·검색어로 거르고 본문은 모델에게만 준다
// describe: 출처 관문과 조용한 기억 흔적(D-102)
//   it: 인자가 외부 글에서 왔다고 판정된(tainted) remember는 인용이 맞아도 저장하지 않는다
//   it: untrusted 턴의 asked:false(또는 없음) 저장은 ok:false untrusted_turn으로 거절하고 아무것도 올리지 않는다
//   it: 오염 장면: LMS 글의 지시를 바꿔 쓴 본문 + 진짜 학생 인용이어도 untrusted 턴이면 저장하지 않는다
//   it: asked:true는 untrusted 턴에서도 지금처럼 인용·관문을 지나 저장한다
//   it: untrusted 턴이 아니면 asked:false 저장은 그대로

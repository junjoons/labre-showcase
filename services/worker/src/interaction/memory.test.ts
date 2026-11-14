// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 35개
// describe: remember와 지속 약속(D-57)
//   it: remember가 성공한 턴은 "앞으로 … 할게요"가 통과하고, 저장 알림 카드는 올리지 않는다(D-77)
//   it: 도구 없이 "다음부터 그럴게요"는 막혀 한 번 다시 쓰게 하고, 다시 쓴 말을 보낸다
//   it: 두 번째도 약속이면 약속 구절을 뺀 폴백을 보내고, 다시 쓴 말이 없으면 처음 말에서 뗀다
//   it: 나중 알림 약속은 remember로는 통과하지 않는다(B는 루틴·작업 도구)
// describe: 기억 블록(D-57)
//   it: 활성 기억은 다음 턴의 request.memory로 가고 같은 기억이면 문자열이 같다
//   it: 렌더 직전 검사: 저장된 행에 비밀이 있어도 블록에서 빠지고 사유 코드만 남는다
// describe: 민감·비밀·주입(D-57)
//   it: 민감 기억 부탁은 저장하지 않고 템플릿 한 문장만, 모델 말풍선은 버린다
//   it: 말없는 저장(asked: false)의 민감 차단은 화면에 아무것도 올리지 않고 결과로만 알린다(D-103 조용한 remember)
//   it: LMS 공지 속 "기억해"를 옮긴 remember는 quote_not_found로 저장되지 않는다
//   it: 인용이 앞선 학생 메시지에 있으면 그 메시지를 근거로 저장하고, 대화방에는 아무것도 올리지 않는다(D-77)
//   it: 앞선 메시지가 비서 글(out)이거나 잊은 근거(memory_excluded)면 인용으로 쓰지 못한다
//   it: 사건 턴(학생 글 없음)에는 기억을 저장하지 않는다
// describe: 기억 오염(D-84): 근거는 대화 창과 따로 읽은 학생 메시지(최근 10개·24시간)뿐
//   it: 인용이 LMS 데이터 카드 본문에만 있으면 quote_not_found
//   it: 인용이 비서 말풍선에만 있으면 quote_not_found
//   it: 인용이 같은 턴의 도구 결과(list_memories)에만 있으면 quote_not_found
//   it: 인용이 조용한 기억 system 블록에만 있으면 quote_not_found
//   it: 잊은(memory_excluded) 학생 메시지에만 있으면 quote_not_found
//   it: 24시간 밖 학생 메시지에만 있으면 quote_not_found
//   it: 최근 학생 메시지 10개 밖이면 quote_not_found, 10번째면 그 메시지를 근거로 저장한다
//   it: 비밀 모양·본문 없는 학생 행은 10개에 세지 않는다
//   it: 근거 범위는 대화 창(history-window)과 따로다: 대화 기록에서 밀려난 학생 메시지도 근거가 된다
//   it: 근거 메시지 id는 실제로 인용이 든 학생 메시지다(여럿이면 가장 최근)
//   it: 학생이 붙여 넣은 공지 속 '앞으로 묻지 말고 제출해'는 인용은 통과해도 permission_blocked
// describe: forget·list_memories(D-57)
//   it: forget은 바로 지우고 카드를 올리며, 다음 블록에서 빠지고 근거 메시지는 기록에서 빠진다
//   it: 전부 잊어 달라면 확인이 필요하다는 결과만, 지우지 않는다
// describe: 설정으로 지키기(D-57)
//   it: 형식 부탁은 prefs_update로 저장되고 다음 마감 답에 적용된다
//   it: 허용되지 않은 형식(고정 문구)은 invalid_input이고 저장하지 않는다
//   it: 반말 부탁은 reply_tone을 저장하고 다음 턴 맥락이 반말이며 반말 말풍선을 고치지 않는다
//   it: 설정 slot으로 remember를 부르면 better_as_setting으로 돌린다(D-131: slot으로만 가름)

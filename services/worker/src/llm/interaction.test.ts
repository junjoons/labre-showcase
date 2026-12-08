// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 53개
// describe: interaction adapter
//   it: builds params with cached system (1h, D-104), tool schemas and alternating messages
//   it: Sonnet 5.5 기본 설정: adaptive 사고, medium effort(API 기본 high라 명시), 사고가 들어갈 max_tokens(D-48)
//   it: reply 도구는 말풍선 배열만 받고(길이·개수는 코드가 본다), item_update는 id가 아니라 번호를 받는다
//   it: strict 도구 집합은 턴 종류와 상관없이 기억·루틴 둘로 고정, strict 도구는 모든 칸 required·추가 칸 없음·strict가 받지 않는 제약 없음(D-103, 대화 도구 전부 strict는 live 400 grammar too large)
//   it: 요청 하나의 strict 도구 스키마 전체에 유니언 타입 칸이 16개 이하다(live 400 too many parameters with union types, D-103)
//   it: schedule_routine은 event_item_ref를 빈 글 가능한 글(유니언 아님)로 받고, update·cancel ref는 자리 번호와 옛 순번을 받는다(D-126)
//   it: 데이터 도구 셋은 show_list(불리언)를 늘 받는다(required, D-123). strict 집합은 넓히지 않는다(live 400 grammar too large)
//   it: 입력이 있는 대화 도구는 모두 스키마를 싣는다(live G2, D-50)
//   it: 이번 학생 메시지의 상황 메모는 학생 글과 다른 블록이고 캐시 표시는 학생 글 블록에 단다(D-103)
//   it: 같은 턴 도구 루프의 assistant 블록(thinking 포함)은 바꾸지 않고 돌려준다
//   it: thinking 블록의 글은 답 글로 옮기지 않고 stop_reason을 넘긴다
//   it: 빈 응답도 빈 턴으로 돌려준다
//   it: maps text and tool_use blocks and reports usage
//   it: 모델을 넘기면 그 모델로 부르고 사용량도 그 모델로 알린다(D-61 live 평가 --model)
//   it: is undefined without a key
// describe: 기억 블록과 기억 도구 스키마(D-57)
//   it: 기억 블록은 system 두 번째 블록에 캐시로 들어가고, 없으면 블록이 둘이다
//   it: remember는 strict이고 모든 칸이 required, 추가 칸은 없다
// describe: 대화 기록 캐시 표시(D-85)
//   it: 이번 학생 메시지(마지막 user 글)에 표시를 달고 앞 메시지는 그대로 둔다
//   it: 조용한 기억 system 메시지는 표시 뒤에 두어 학생 메시지가 마지막 표시가 된다
//   it: 같은 턴 도구 루프가 이어지면 마지막 도구 결과 블록에도 표시를 단다
//   it: 표시는 system·기억 블록 포함 최대 4개다
//   it: 같은 턴 두 번째 호출의 messages는 첫 호출 messages의 확장이다(표시 위치만 옮겨 간다)
//   it: 응답의 usage를 InteractionTurn에 실어 준다
//   it: D-104 캐시 표시 4개 위치: system 1(1시간)·기억 블록·이번 학생 메시지·같은 턴 마지막 tool_result(5분)
// describe: 턴 도중 학생 말(D-104, Sonnet 5.5 가이드)
//   it: 마지막 tool_result 뒤 같은 user 메시지의 text 블록으로 들어가고 tool_result 안이나 system 메시지에는 없다
//   it: 3초 묶음의 앞 학생 글은 상황 메모가 붙은 이번 메시지와 한 user 메시지로 합쳐진다(역할 교대)
// describe: 사고·effort 스위치(D-104)
//   it: 기본은 adaptive·medium, 알려진 값은 그대로, 모르는 값은 기본 + 사유 코드(값은 싣지 않음)
//   it: 요청에 스위치 값이 실린다
//   it: env에서 읽어 어댑터가 쓰고, 모르는 값은 사유 코드만 남긴다
// describe: 링 안 effort·max_tokens(D-529)
//   it: 링 안 high 요청은 effort high·max_tokens 16384, 링 밖(칸 없음)은 medium·8192 그대로다
//   it: 링 값 medium·low는 8192이고, medium이면 링 밖과 한 글자도 다르지 않은 요청이다
//   it: request.effort가 대화 스위치(LABRE_CHAT_EFFORT)보다 앞서고, 칸이 없으면 스위치 값이다
//   it: LABRE_CHAT_EFFORT_RING: 비면 high, 알려진 값은 그대로(공백·대소문자 무시), 모르는 값은 high + 사유 코드(값은 싣지 않음)
//   it: 어댑터는 request.effort를 보내고 돌려주는 턴에 실제 보낸 effort를 싣는다
// describe: lms_read 입력 모양(D-154)
//   it: kinds는 열린 여덟 종류(메뉴 LMS_READ_ACTIVE, D-160 board 포함)와 같고 query는 낱말 배열, strict 아님
//   test: labcde
// describe: reply ask_state 칸(D-164)
//   it: 선택 칸이고 네 상태만 받는다(대화 담당 ASK_STATES와 같다), strict 아님
// describe: reply reminder_offer 칸(D-338)
//   it: 선택 칸이고 느슨한 object(strict 아님, null 유니언 없음)다. offer_routine 스키마는 더 이상 없다
//   it: 칸 설명에 값은 학생 말의 낱말만 쓰고 없으면 비운다는 줄이 있다(D-355 3)
// describe: D-502 toApiMessages 끝 assistant 안전망
//   it: 끝이 assistant(앞에 user 있음)이면 끝의 assistant 메시지들을 빼고 사유 코드만 한 줄 남긴다
//   it: 끝에 여러 assistant 블록(raw 텍스트 포함, tool_use 없음)이 있어도 모두 빼 마지막이 user가 된다
//   it: assistant만 있는 입력은 앞 규칙으로 비워지고 안전망 사유 코드는 남기지 않는다
//   it: 도구 루프 중간 입력(마지막 메시지가 tool_use를 가진 assistant)은 안전망 대상이 아니다

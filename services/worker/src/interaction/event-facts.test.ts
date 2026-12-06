// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 33개
// describe: findLaterAnsweredAsk (asks.ts 장부 대조)
//   it: 그 부탁 뒤 같은 과목 번호·종류를 다시 물어 답받은 부탁을 찾는다
//   it: 여러 개가 맞으면 가장 최근에 답받은 부탁을 고른다
//   it: 다른 과목, 다른 종류, 앞선 부탁, 아직 답 못 받은(folded/working) 부탁은 맞지 않는다
//   it: follow/readSpec의 과목 이름이 서로 포함돼도 맞고 결과에는 원문 과목 글을 싣지 않는다
//   it: 둘 다 전 과목(course null)이고 같은 종류면 맞고, 시도 종류가 없는 부탁은 null이다
// describe: countApologiesToday & countUnannouncedArrivals
//   it: 오늘(서울) 학생에게 나간 사과 말풍선만 세고, 학생 말·어제 사과·결과 카드는 빼고 센다
//   it: 마지막 Labre 발화 뒤 도착한 완료·실패 작업만 아직 안 알린 도착분으로 센다
// describe: buildEventFacts (구조 사실 한 줄씩, 외부 글 원문 없음)
//   it: TurnKind로 새 일을 맡길 수 없는 차례 사실 줄을 만들고 5가지 사실을 한 줄씩 담는다
//   it: event TurnKind는 결과 도착 차례로, 0일·답받은 부탁 없음·0건도 정확히 만든다
//   it: student TurnKind는 새 일을 맡길 수 없는 차례 줄을 만들지 않는다
// describe: planEvent & eventMessage: 스위치 꺼짐(불변) vs 켜짐(사실화)
//   it: 꺼져 있으면(옵션 없음 또는 eventFacts: false/null) 사건 글·planEvent가 전과 글자 하나 같다(해시 대조)
//   it: 켜지면 planEvent의 fold는 mustSpeak false·fallback 빈 배열이다(until 유무 모두)
//   it: 켜지면 접기·깨움·읽기 끝·작업 끝 사건 글에서 "~할 차례예요"·사과 순서 지시·next·깨움 again을 걷고 5가지 사실을 싣는다
// describe: createInteraction 통합: BUG-bubbles-stale-apology 뿌리 제거 + 권한·학생 턴 불변
//   it: exp.eventFacts 켜짐: 48시간 접기에서 모델이 wait하면 말·재호출·대체 줄 없이 조용히 닫고 exp.eventFacts·exp.event_silent를 남긴다
//   it: exp.eventFacts 켜짐: 접기에서 모델이 말하기로 고르면 그대로 보내고 exp.event_silent는 남기지 않는다
//   it: exp.eventFacts 켜짐: 깨움(task_overdue) 침묵 시 again 재호출(event.result_retry)을 끄고, 학생 턴 침묵은 그대로 답을 만든다
//   it: exp.eventFacts 켜짐: 사건 턴 도구 목록과 task_create event_turn 거절이 꺼짐과 완전히 같다
//   it: exp.eventFacts 켜짐: lms_read_done 사건 글에서도 지시 문장을 걷고 5가지 사실을 싣는다(wait이면 조용히 닫고 exp.event_silent)
// describe: D-501 shown_as_card: 이미 카드로 보인 것 구조 사실 (단위)
//   it: shownCardKind는 dataCardKind 분류(deadlines·attendance·notices)만 열거값으로 판정한다
//   it: 같은 부탁이 열린 뒤 나간 목록 카드만 종류별로 세고, 열리기 전·다른 부탁·받은 행·비데이터 카드는 세지 않는다
//   it: 카드가 하나도 없으면 shown_as_card 칸과 사실 줄이 없다
//   it: 카드가 있으면 shown_as_card 구조 칸과 사실 한 줄(지시 문장 없음)을 싣고, 외부 글 표지가 섞인 종류는 걸러 출력에 한 글자도 남기지 않는다
//   it: exp.eventFacts만 / exp.arrivals만 / 둘 다 켠 경우 모두에서 사건 글에 같은 사실이 두 번 나오지 않는다
// describe: D-501 createInteraction 통합: 사건 글 shown_as_card 사실 조립
//   it: 목록 카드가 붙은 나간 행이 있는 부탁의 읽기 끝 사건: eventFacts만·arrivals만·둘 다에서 한 번씩 실리고 꺼짐은 전과 같은 바이트다
//   it: 카드 없는 부탁·열리기 전 카드·다른 부탁의 카드는 세지 않는다
//   it: 작업 끝(task_done)과 깨움(ask_wake) 사건 차례에서도 같은 부탁의 목록 카드가 shown_as_card에 한 번 실린다

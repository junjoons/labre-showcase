// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 56개
// describe: recordFact 판정 (D-364)
//   it: ① 사전에 없는 칸은 unknown_slot, 아무것도 쓰지 않는다
//   it: ② 값 모양이 틀리면 bad_value(습관이 아닌 시각, 숫자 든 학과, 애매한 시각)
//   it: ③ 인용과 값이 묶이면 student_said로 memories에 쓰고 옛 학번 표에도 겸해서 쓴다
//   it: ③ 글자 대조는 공백·전각·대소문자를 맞춰 본다
//   it: ③ "네"·"그거로"는 값을 품지 않아 student_said가 못 된다(행동 대상 칸은 not_bound)
//   it: ③ 인용은 학생 글에 있지만 값이 인용 밖이면 묶이지 않는다
//   it: ③ 학생 글에 없는 인용(지어낸 인용)은 묶이지 않는다
//   it: ③ 사건 턴(학생 글 없음)에는 인용이 무엇이든 묶이지 않는다
//   it: ③ 정규화 함수가 인용에서 값을 만들면 묶인다("점심쯤"→12:00, 정규형 저장)
//   it: ③ 근거 범위 안 앞선 학생 글의 인용도 묶이고 그 메시지를 근거로 남긴다
//   it: ④ 묶이지 않아도 model_inferred를 받는 칸은 짐작으로 저장한다
//   it: ④-2 요일만 말한 마감("목요일")은 대화 도구와 같은 날짜 읽기로 묶고, 다른 요일 값은 묶지 않는다(D-365)
//   it: ④-2b 마감은 인용 없이도 학생 글이 가리키는 날(숫자 날짜·요일 표기·시각)과 같으면 묶고, 제목은 인용에 없어도 된다(D-508)
//   it: ④-2c 날은 근거 범위 안 앞선 학생 글에서, 상대 날짜 말(다음 주 화요일)로도 묶는다(D-508)
//   it: ④-3 외부 글을 읽은 턴은 묶이지 않은 마감 값을 학생이 말한 것으로 올리지 않는다(D-469)
//   it: ④ 학생 마감(user_items)은 묶이지 않아도 학생 말로 저장하고(D-467) 같은 값은 하나로 저장
//   it: ⑤ 외부 글과 8자 이상 겹치고 학생 글에는 없는 값은 external: 행동 대상 칸은 거절
//   it: ⑤ 학생도 같은 말을 했으면 외부 글과 겹쳐도 student_said다
//   it: ⑤ external을 짧은 구조 값으로 받는 칸은 그 모양일 때만 external로 저장한다
//   it: ⑥ 모델이 주장한 출처는 올리지 못한다(card_pick·code_computed 라벨 세탁 불가)
//   it: ⑥ 모델이 줄 수 있는 어떤 입력으로도 card_pick 행이 생기지 않는다
//   it: ⑧ 민감한 말은 sensitive_needs_ask, 비밀은 secret로 저장 없이 거절
//   it: ⑧ 교수님 메일 칸의 그 주소 자체는 비밀 연락처로 보지 않지만 다른 연락처가 섞이면 secret
//   it: ⑧ 학생 마감 제목의 "제출"은 권한 낱말로 막지 않는다(user_items는 규칙이 아니다)
//   it: ⑨ 학생이 지운 칸(억제 목록)은 suppressed
//   it: ⑩ 한 턴에 3개까지, 넘으면 over_limit
//   it: ⑦ 시각 값은 정규형(HH:MM)으로 저장한다(9:00 → 09:00)
// describe: 덮어쓰기 우선순위와 소유 (D-364)
//   it: ⑪ 짐작(model_inferred)은 학생이 말한 값을 덮지 못한다(lower_origin), 행은 그대로
//   it: ⑪ 학생의 새 정정은 언제나 덮고 옛 행은 superseded로 남는다(감사 기록에 본문 없음)
//   it: ⑪ 출처 순위: code_computed > external > model_inferred
//   it: ⑫ 다른 학생의 행·지운 행·만료 행은 덮어쓰기 기준이 아니다
//   it: ⑬ 살아 있는 값이 같으면 갱신 없이 unchanged(턴 개수도 안 셈)
//   it: 로그에는 사유 코드만, 값·인용·학과는 없다
// describe: recordCardPick: 카드 선택은 코드만 기록한다 (D-364)
//   it: 열린 카드의 선택지 값으로 card_pick을 쓰고 학생 값도 덮는다
//   it: 값은 카드가 가진 선택지에서만 온다(입력 값 객체를 그대로 쓰지 않는다)
//   it: 없는 카드·남의 카드·닫힌 카드·다른 칸·없는 선택지는 같은 모양으로 거절
//   it: 카드 선택도 억제·비밀 검사를 지난다
// describe: 저장소 거절 매핑과 근거 학생 범위 (D-402)
//   it: 저장소가 MemoryLowerOriginError를 던지면 던지지 않고 lower_origin 거절 네 칸을 돌려준다
//   it: 저장소가 MemorySuppressedError를 던지면 suppressed 거절을 돌려준다
//   it: 다른 오류는 fact_write.store_failed 로그 뒤 그대로 던진다
//   it: 메모리 저장소를 그대로 써도 두 학생의 행·지운 행은 서로 근거가 되지 않는다
// describe: 마감 칸 권한 판정 라벨(D-515, turn.permitLabel)
//   it: student 라벨은 글자 대조 없이 student_said, external 라벨은 external로 저장하고 사유를 달리 적는다
//   it: 라벨이 없으면(링 밖) external 마감은 지금처럼 external_not_allowed로 거절한다
//   it: 사건 턴(D-628): 라벨 external은 차례 종류와 상관없이 external로 저장한다(근거 id 빈 배열)
//   it: 사건 턴(D-628): 라벨 student는 학생 글 없는 차례에서 유효하지 않아 not_bound로 거절한다(student_said 0)
//   it: 사건 턴(D-628): 라벨이 없으면 지금처럼 쓰지 않는다(외부 글 겹침이 있으면 external_not_allowed, 없으면 not_bound)
//   it: 사건 턴(D-628): 라벨 external이어도 차례당 3건 상한·학생 상한 100건은 그대로다
//   it: external 쓰기는 학생이 버리거나 끝낸 행을 되살리지 못한다: 행 불변, unchanged(origin은 기존 행 기준)
//   it: 학생 말(student 라벨)은 학생이 버린 행을 지금처럼 다시 연다
//   it: 학생 말은 external 행을 덮고, external 쓰기는 student_said 행을 덮지 못한다
//   it: 차례당 새 사실 3개 상한과 비밀 모양 검사는 라벨이 있어도 그대로다

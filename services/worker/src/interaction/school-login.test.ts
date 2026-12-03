// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 38개
// describe: request_school_login: 도구와 인자(D-316)
//   it: 도구 목록에는 금고 메타 포트가 있을 때만 있고 설명에 계정 정보를 말로 받지 않는다고 쓴다
//   it: site가 hanyang이 아니면(임의 주소 문자열 포함) 거절하고 카드 행이 없다
//   it: 사건 턴에서는 받지 않는다(출처 관문)
// describe: request_school_login: outcome 다섯 가지(D-316)
//   it: 금고 항목이 없으면 card_posted와 카드 행 하나(고정 글·card_ref·card 모양·만료 24시간 UTC)
//   it: 올바른 항목이 있으면 already_connected이고 행이 없다
//   it: 열린 카드(결과 행도 만료도 없음)가 있으면 card_already_open이고 행이 늘지 않는다
//   it: 만료된 카드는 열린 카드가 아니다
//   it: cancelled 결과 뒤 30분은 cooldown이고 그 뒤에는 다시 올린다
//   it: 하루 카드 상한을 넘으면 unavailable(daily_limit)이다. 어제 카드는 세지 않는다
//   it: 금고 메타를 못 읽으면 unavailable(read_failed)이고 카드가 없다. 사유 코드만 남는다
//   it: 학교 주소인데 ask 항목만 있으면 wrong_item이고 카드 변형은 fix_item이다
//   it: 같은 턴에 두 번 부르면 두 번째는 card_already_open이고 카드는 하나다
// describe: 카드 순서(D-316): 말풍선 뒤에 카드
//   it: 같은 응답에 reply와 도구가 오면 말풍선 → 카드 순으로 올라가고 모델을 다시 부르지 않는다
//   it: 도구만 먼저 부르고 결과를 본 뒤 말해도 카드는 그 말 뒤에 올라간다
//   it: already_connected면 같은 응답의 말을 보류하고 모델이 사실을 보고 다시 말한다(카드 없음)
// describe: 결과 행(D-316): 학생 말처럼 집되 사실로 믿지 않는다
//   it: 금고가 비어 있는데 saved 결과 행이 오면 labre_note는 없음이고 도구는 account_state none이다
//   it: 금고에 올바른 항목이 생기면(결과 행과 상관없이) labre_note가 연결됨이다
//   it: 모르는 card_id의 결과 행이 와도 죽지 않고 쿨다운·열린 카드 계산에 끼지 않는다
//   it: 모양이 틀린 결과 행(card 칸 없음·다른 id)은 카드를 닫지 못한다
// describe: <labre_note> 학교 계정 줄(D-316)
//   it: 없음·연결됨·잘못 넣은 항목 있음은 금고 메타에서만 온다
//   it: 금고 메타를 못 읽으면 줄을 넣지 않는다
//   it: 상태 함수와 줄 글
// describe: 비밀 모양이 프롬프트·도구 결과·로그에 없다(규칙 1)
//   it: 카드 흐름 전체의 요청·결과·로그·행이 secret-detector를 통과한다
// describe: 비밀번호 감지 턴(secretTurn, D-316)
//   it: SECRET_REPLY 뒤에 카드를 올리고 모델을 부르지 않으며 학생 행은 지워진다
//   it: 수신 루프 길(receive)도 같다
//   it: 계정이 이미 연결돼 있으면 카드를 올리지 않는다
//   it: 하루 상한에 닿으면 카드를 더 올리지 않는다
//   it: 금고 메타를 못 읽어도 칠 곳(카드)을 준다
//   it: 금고 메타 포트가 없으면 지금처럼 안내 한 줄만 올린다
// describe: lms-problem 안내(D-316)
//   it: login_blocked·logged_out의 other_ways는 request_school_login이고 금고를 확인하라는 안내가 없다

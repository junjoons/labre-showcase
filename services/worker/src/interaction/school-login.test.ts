// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 69개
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
// describe: D-600 스위치 LABRE_ACCOUNT_CARDS
//   it: on일 때만 켜진다
//   it: (0) 꺼짐: 네이버는 invalid_input, 스키마·설명은 지금 그대로(hanyang만)
//   it: (0) 꺼짐: 잠긴 항목이 있어도 connected이고 잠김 조회는 0번, 줄은 연결됨
//   it: 켜짐: 스키마 site 열거는 코드 목록 키와 같고 설명이 목록 사이트를 말한다(말하는 법은 그대로)
// describe: D-600 켜짐: 목록 사이트 카드·잠김 카드
//   it: (가) 네이버 항목이 없으면 naver connect 카드(고정 글, origin·by 없음)
//   it: (나) 네이버 항목이 ask 정책으로 있으면 연결됨이라 카드가 없다
//   it: (다) 한양대 항목이 auto인데 잠기면 fix_password 카드이고 계정 줄은 비밀번호 확인 필요
//   it: (라) 네이버 항목이 잠기면 fix_password
//   it: (마) 잠김을 못 읽으면 도구는 unavailable(read_failed)이고 카드가 없으며 계정 줄도 넣지 않는다
//   it: (바) custom·목록 밖 문자열·주소·origin 칸은 invalid_input이고 카드 0
//   it: (바) 모델 길이 만든 카드는 어느 사이트든 목록 키이고 origin·by가 없다
// describe: D-600 학생이 부른 카드(by student): 상한·쿨다운 예외는 스위치와 상관없다
//   it: (사) ${label}: 학생 카드 6장이 오늘 있어도 모델 카드가 올라간다
//   it: (사) ${label}: by 없는 카드 5장이면 daily_limit, by student인데 모양이 틀린 카드도 Labre 카드로 센다
//   it: (사) ${label}: 학생 카드 뒤 cancelled는 쿨다운을 만들지 않는다(Labre 카드 cancelled는 만든다)
//   it: (아) ${label}: 열린 카드가 있으면 학생·Labre 카드 구분 없이 card_already_open
//   it: (자) ${label}: 학생 custom 카드의 주소는 모델 요청·도구 결과·로그 어디에도 없고 판단에 쓰이지 않는다
//   it: (꺼짐) 네이버 카드의 결과 행이 와도 깨지지 않고 학생 말처럼 집으며 연결 여부는 금고 메타로 읽는다
// describe: D-600 (차) 한양대 카드는 스위치를 켜도 한 글자도 같다
//   it: 도구 결과 글과 카드 JSON 모양·본문이 꺼짐과 같다
//   it: 비밀번호 감지 턴은 켜져도 잠김을 읽지 않는다(지금 동작 그대로)
// describe: D-600 상태 함수(schoolAccountState)
//   it: 한양대 밖 사이트는 origin이 정확히 있어야 연결됨이고 policy는 보지 않는다(스위치와 상관없이 쓸 수 있다)
//   it: locked: 연결된 항목이 모두 잠겼을 때만. 잠기지 않은 연결 항목이 하나라도 있으면 connected
//   it: 계정 줄: locked는 비밀번호 확인 필요(다른 사이트는 사이트 이름)
// describe: D-600 금고 메타 잠김 읽기(createSupabaseVaultMeta)
//   it: locks 없이 부르면 함수를 부르지 않고 locked 칸도 없다(암호문 칸은 고르지 않는다)
//   it: locks: true면 vault_lock_state(p_user)로 locked를 채운다
//   it: 함수 오류·모양 틀림·항목 빠짐은 던진다(잠기지 않음으로 돌려주지 않는다)

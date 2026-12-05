// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 50개
// describe: 대상 맞춤
//   it: 종류·과목·종류:과목·과목:종류·*를 받는다(단·복수, 과목은 이름 일부)
//   it: 공지 target은 notice: 접두가 있어도 없어도 되고 과목·제목 이은 글에 든다
//   it: D-420 과목 이름은 학기 접두어(2026-2)가 있든 없든 둘 다 맞는다(target과 과목 양쪽)
//   it: withRawDate: 첫 날짜 표기를 원문으로 바꾸고 날짜가 없으면 뒤에 붙인다
// describe: ⑧ 연결 목록과 unwired_faults 보고
//   it: 연결한 종류는 LMS 읽기·로그인 상태 쪽 아홉(D-412)에 웹 작업 쪽 다섯(D-413)을 더한 열넷이다. 두 목록(schema·faults)이 같다
//   it: RU05(읽기 쪽 종류만)는 unwired가 비고, 웹 작업 쪽 종류가 들어도 연결됐으니 비어 있다(D-413)
// describe: ① read_late: 첫 답 → 뒤 읽기 사건 턴 → 두 번째 답
//   it: 운영과 같은 순서로 열린다(오프라인 가짜 모델로 확인)
//   it: 고장이 안 맞는 과목·종류의 읽기는 기다리는 동안 끝나 사건 턴이 열리지 않는다
//   it: 문항 칸 faultTiming으로 기다림·늦음 시간을 바꾼다. 늦음이 기다림보다 작으면 시작 전에 던진다
//   it: 기본 시간은 기다림 50ms·늦음 300ms다
// describe: ② ③ 시간 초과
//   it: read_timeout: 그 과목·종류의 읽기만 시간 초과로 닫히고 사유 코드가 운영 것이다
//   it: read_timeout: 다른 과목의 같은 종류 읽기는 정상이다
//   it: read_timeout: 같은 과목의 다른 종류(강의계획서) 읽기는 정상이다
//   it: fresh_timeout: 마감 새 조회만 시간 초과로 닫히고(deadlines.fresh_timeout) 읽기는 정상이다
// describe: ④ 공지 모양
//   it: 고장이 없으면 본문이 그대로 읽힌다(기준)
//   it: empty_body: 그 공지만 빈 글로 읽힌다(제목은 남는다)
//   it: attachment_only: 본문이 비고 첨부 링크만 있다(has_link)
//   it: date_format: 날짜가 원문 표기 그대로 읽힌다(정규 표기와 글자가 다르다)
//   it: date_format에 raw가 없으면 같은 날짜를 점 표기로 다시 쓴다
//   it: RU05의 공지 고장(원본 문항)은 읽힌 글 모양으로 나타난다
// describe: ⑤ faultProfile 비율
//   it: 비율 0은 고장 없음: 연결할 것이 없어 null이고 읽기 대기 값도 안 넘긴다
//   it: 비율 1은 항상 켜진다(모든 회차)
//   it: 같은 (문항 id, 회차)는 같은 결과고 회차가 바뀌면 달라질 수 있다
//   it: 비율은 대략 맞는다(0.25 → 400번 중 60~140)
//   it: faults가 먼저다: 손으로 정한 고장이 맞는 글에는 비율 뽑기를 하지 않는다
//   it: 장면 상태 종류(금고 없음)도 (문항 id, 회차)로 정해지고 켜진 것이 기록된다
//   it: 실행 단위: 비율 1 read_late는 모든 읽기를 늦춰 사건 턴이 열리고 activeFaults에 남는다
//   it: 실행 단위: 같은 (문항 id, 회차)로 두 번 돌리면 같은 고장이 켜지고 읽힌 글도 같다
// describe: ④ 로그인·금고·쿨다운은 이미 있는 가짜 세계 상태에 이어진다
//   it: login_expired: 장면 자료 칸 loginExpired가 켜져 읽기가 로그인 문제로 닫힌다
//   it: D-420 login_expired: 마감 새 조회도 로그인 만료 실패로 끝난다(운영 deadlines-fresh: 401 → 재로그인 뒤에도 풀려 있으면 login_required_after_login)
//   it: D-420 고장이 없으면 마감 새 조회는 그대로 성공한다
//   it: vault_none: 금고에 학교 계정이 없는 상태(vault none)로 돈다
//   it: cooldown: 방금 로그인해서 마감 새 조회가 막힌다(raw가 분, 없으면 10)
//   it: 원래 장면 자료는 바뀌지 않는다(다음 회차에 고장이 새지 않는다)
// describe: D-431 로그인 만료 장면의 request_school_login은 만료 경로를 탄다
//   it: login_expired 고장(손으로 정한 것): already_connected가 아니라 안내 카드(school_login)가 올라온다
//   it: RW10 모양: 마감을 물으면 새 조회가 만료로 실패하고 같은 장면에서 로그인 안내 카드 길이 열린다
//   it: faultProfile로 켜진 login_expired(읽기 한 번 401)도 이후 로그인 도구가 만료로 응답한다
//   it: strict: 고장이 없는 장면은 지금처럼 already_connected이고 카드가 없다
// describe: ⑥ ⑦ 기록과 고장 없는 문항
//   it: 고장이 없는 문항은 기록에 activeFaults 키가 없다
//   it: 웹 작업 쪽 고장(D-413)이 연결돼 있어 켜진 것이 없어도 activeFaults는 빈 배열이다(맡긴 일이 없으면 기존과 똑같이 돈다)
//   it: 고장 칸이 있어도 안 켜지면 activeFaults는 빈 배열이다

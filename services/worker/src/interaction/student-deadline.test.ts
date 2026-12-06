// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 31개
// describe: deadline_add(D-329)
//   it: 도구 목록에는 저장소가 있을 때만 있고 설명에 알림이 아니라는 말이 있다
//   it: (a) 정상: 요일+제목이면 행 1건과 템플릿 카드 1건이 생기고 결과에 내부 id가 없다
//   it: 시각을 말했으면 그 시각(15:00 서울)으로 둔다
//   it: (b) 같은 마감을 두 번 말해도 한 행이고 둘째는 duplicate다
//   it: (c) 학생 글에 없는 인용이어도 거절하지 않고 지켜보는 로그만 남긴다(D-467)
//   it: (c) 칸 값이 학생 글에 없어도(제목을 지어내도) 거절하지 않고 저장하며 지켜보는 로그를 남긴다(D-467)
//   it: (c) InteractionDeps에 12/8 실험 스위치 선택 칸 exp가 있다(D-479)
//   it: (c) 사건 턴(학생 글 없음)에서는 받지 않는다
//   it: (d) 날짜를 못 풀면 invalid_date와 student_words, 저장 0
//   it: (d) 오전·오후가 불분명하면 되묻는 거절이고 저장 0
//   it: (d) 이미 지난 때면 time_passed이고 저장 0
//   it: (e) 비밀 모양 제목이면 저장 0
//   it: (f) 활성 student 행이 100개면 limit이고 저장 0
//   it: (g) 저장 실패면 save_failed이고 확인 카드는 없다
//   it: (h) 저장한 마감은 마감 답에 student_added와 출처 글로 나오고 item_update 폐기로 빠진다
//   it: (h) 새 조회(fresh) 답에도 student 행이 같이 실린다
//   it: 폐기한 같은 마감을 다시 말하면 새로 적는다
//   it: (i) 서울 자정 경계: UTC 15:00 직후 말한 "오늘"은 서울 다음 날 기준이다
//   it: 제목·과목은 길이 상한(120·40)에서 자른다
// describe: deadline_add 설명(D-355 3)
//   it: title은 학생이 쓴 낱말로 짓는다
// describe: 문 없는 옛 저장 길(D-365: 사실 쓰기 보조가 없을 때)
//   it: 같은 결과·확인 줄로 저장한다
// describe: deadline_saved 구조화 카드(D-494)
//   it: 시각 미정(time_unknown true) 저장: 확인 줄 행에 card_ref와 스키마 통과 card가 달린다
//   it: 과목 없음(course null)·시각 있음(time_unknown false): 같은 모양의 카드를 올린다
//   it: 중복 저장(duplicate)이어도 같은 card_ref와 같은 card를 올린다
//   it: 저장 실패에는 post가 호출되지 않고 카드가 없다
//   it: 도구 직접 호출: post가 body와 함께 cardRef·스키마 통과 card를 받고, DB에서 다시 읽은 값으로만 만든다
//   it: DB 제목이 60자를 넘어도 카드는 60자 안에서 스키마를 통과한다

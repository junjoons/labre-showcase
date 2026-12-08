// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 16개
// describe: D-506 (a) exp.principles 켜짐 + show_list true + 모델 응답: 한 화자
//   it: 카드만 먼저 올리고 코드 첫 줄은 말하지 않는다(순서: 카드 → 모델 말, code_line_shown: false)
//   it: 기간 안 항목이 0건이고 기간 밖 항목만 있는 목록도 켜짐이면 코드 첫 줄 없이 카드 → 모델 말 순서다
//   it: 먼저 나간 머리말(earlySent > 0)이 있고 결과 뒤 모델 응답이 비어도 코드 첫 줄은 붙지 않는다
//   it: expFor로 학생별로 켠 경우 켠 학생만 한 화자, 끈 학생은 기존 순서다
// describe: D-506 (b) exp.principles 켜짐 + 모델 말이 하나도 안 나간 차례: 카드 뒤 코드 첫 줄 1번
//   it: 결과 뒤 빈 응답이면 카드 1번 뒤 코드 첫 줄 1번이 나가고 카드는 다시 올리지 않는다
//   it: 결과 뒤 wait로 끝나도 카드 1번 뒤 코드 첫 줄 1번이 나간다
//   it: 결과 뒤 {{list}}만 내서 모델 말풍선이 0개여도 카드 1번 뒤 코드 첫 줄 1번이 나간다
// describe: D-506 (c) 스위치 꺼짐: 기존 순서(코드 첫 줄 → 카드 → 모델 말)와 바이트 유지
//   it: exp 없음·빈 객체·principles false·다른 스위치만 켬 모두 같은 메시지 순서·본문·결과 JSON 바이트다
// describe: D-506 (d) deadlines_list covers.not_has 범위 사실(exp.principles 켜짐 때만)
//   it: 켜짐이면 마감 시각 없는 과제(lms_read assignment)와 물은 기간 밖 낸 과제(submitted) 두 사실이 실린다
//   it: 꺼짐이면 covers.not_has가 기존 고정 글 그대로이고 결과 JSON 바이트가 같다
// describe: D-506 (e) showListNow의 다른 kind(출결 목록)도 같은 한 화자 규칙
//   it: 출결 show_list true: 켜짐 + 모델 응답은 카드 → 모델 말, code_line_shown false, 꺼짐과 같은 카드 1개

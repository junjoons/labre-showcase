// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 9개
// describe: toAttendanceRows (D-41, D-45 학습현황 출처)
//   it: 출결 반영 항목마다 lms_attendance 열 모양으로 만든다(영상·수업 출석부 모두)
//   it: id는 고정이고 같은 번호의 user_items id와 겹치지 않는다
// describe: toDbRows
//   it: 기한 있고 끝내지 않은 항목만 user_items 열 모양으로 만든다
//   it: 같은 입력은 같은 id이고 사용자나 항목이 다르면 id가 다르다
//   it: 출결 대상 아님은 이유에 남기고 비출결 항목은 이유가 없다
// describe: staleIds
//   it: 이번 결과에 없는 기존 id만 돌려준다

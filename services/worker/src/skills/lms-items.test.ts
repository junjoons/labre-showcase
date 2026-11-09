// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 17개
// describe: toAttendanceRows (D-41, D-45 학습현황 출처)
//   it: 출결 반영 항목마다 lms_attendance 열 모양으로 만든다(영상·수업 출석부 모두)
//   it: id는 고정이고 같은 번호의 user_items id와 겹치지 않는다
// describe: toDbRows
//   it: 기한 있고 끝내지 않은 항목만 user_items 열 모양으로 만든다
//   it: 영상 행은 길이(초)와 주소를 담고 열리는 날은 담지 않는다(D-73)
//   it: 같은 입력은 같은 id이고 사용자나 항목이 다르면 id가 다르다
//   it: 출결 대상 아님은 이유에 남기고 비출결 항목은 이유가 없다
// describe: staleIds
//   it: 이번 결과에 없는 기존 id만 돌려준다
// describe: toDbRows 과제·토론 (D-73)
//   it: 미제출 과제는 종류·주소와 함께 저장한다
//   it: 제출 완료 과제·토론은 건너뛰지 않고 submitted로 저장한다(modules 완료로 합쳐진 것도)
//   it: modules 완료 영상은 그대로 저장하지 않는다
//   it: 마감 없는 과제·토론은 저장하지 않고, 마감 지난 미제출은 저장한다
//   it: 열리는 날이 미래인 과제는 opens_at을 채워 저장하고 영상 길이는 담지 않는다
//   it: modules와 assignments 어느 쪽에서 읽어도 같은 id다

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 23개
// describe: restoreCandidate
//   it: 만료 31분 된 card.offer는 값 그대로 돌려준다
//   it: 만료 후 25시간이면 too_old
//   it: 평문 질문 행과 그 앞 코드 저장 마감 행이면 question
//   it: 질문 행인데 마감 행이 없으면 no_deadline_row
//   it: 질문 행과 마감 행 사이에 학생 말이 있으면 같은 턴이 아니라 no_deadline_row
//   it: 후보 뒤에 알림 저장 행이 있으면 superseded
//   it: 질문 뒤에 다른 알림 제안 행이 있으면 그 제안이 후보이고 이전 질문은 되살리지 않는다
//   it: done_at이 있는 제안은 already_done
//   it: 수락 표시(accepted_by)가 있어도 already_done
//   it: 다른 사용자 행은 other_user
//   it: 제안 안의 user_id가 다르면 other_user
//   it: 만료 전 제안은 not_expired(지금 경로가 다룬다)
//   it: 이번 턴 학생 묶음 안 행은 건너뛴다
//   it: 알림과 무관한 직전 행은 no_candidate
//   it: 행이 없으면 no_candidate
//   it: 올라오면 알려 드릴까요 같은 지켜보기 물음은 정규식이 거절하면 후보가 아니다
// describe: questionSchedule(질문 글에서 때 읽기, D-390)
//   it: %s → %s(마감이 내일 하나면 마감 당일)
//   it: 마감이 모레면 내일 아침은 마감 전날이다
//   it: 내일인데 마감 날이 갈리거나 멀면 읽지 않는다
//   it: 때 낱말이 없거나 둘이거나 오전·오후가 갈리면 읽지 않는다
//   it: 마감 전날·당일 낱말은 날짜 없이도 읽는다

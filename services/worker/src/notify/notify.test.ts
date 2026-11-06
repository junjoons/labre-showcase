// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 13개
// describe: 시각
//   it: D-1 18:00, 월 08:30
// describe: sendD1
//   it: 미완료만 한 푸시로 묶고 deliveries에 남긴다
//   it: 하나면 템플릿 문구, 다 완료면 발송 없음
//   it: 내일 마감이 아니면 보내지 않는다
// describe: sendWeekly
//   it: 이번 주 미완료만 묶는다
// describe: sendChange / 억제 / 열람
//   it: 즉시 발송
//   it: 현재 설정은 밤에도 보낸다 (Q-25)
//   it: 설정에서 proactive를 켜면 21~08시는 억제 사유를 남긴다
//   it: 열람을 기록한다

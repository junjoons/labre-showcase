// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 18개
// describe: 시각
//   it: D-1 18:00, 월 08:30
// describe: sendD1
//   it: 미완료만 한 푸시로 묶고 deliveries에 남긴다
//   it: 하나면 템플릿 문구, 다 완료면 발송 없음
//   it: 내일 마감이 아니면 보내지 않는다
// describe: sendWeekly
//   it: 이번 주 미완료만 묶는다
// describe: 출결 대상 아닌 자료는 알림에 없다 (D-223)
//   it: sendD1: 섞인 입력에서 할 일만 보내고 deliveries에도 할 일만 남긴다
//   it: sendD1: 출결 대상 아닌 자료만 있으면 보내지 않는다
//   it: sendWeekly: 섞인 입력에서 할 일만 센다
//   it: d1Text: 여러 건이면 종류별 개수, 한 건 영상은 시청 · 출결 반영
// describe: sendChange / 억제 / 열람
//   it: 즉시 발송
//   it: 현재 설정은 밤에도 보낸다 (Q-25)
//   it: 설정에서 proactive를 켜면 21~08시는 억제 사유를 남긴다
//   it: 열람을 기록한다

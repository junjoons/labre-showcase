// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 9개
// describe: traceFixture
//   it: 기대 항목마다 짝과 불일치 사유(종류·날짜·LMS 충돌), 놓친 기대는 item null
//   it: 짝 없는 항목은 거짓·선택·금지어로 사유를 단다
//   it: 항목마다 종류·계산된 날짜·시각·확인 필요 사유 코드·받아쓴 글 위치를 남긴다
//   it: 합치기 전 경로별 후보와 버린 수를 남긴다
//   it: quotes false면 인용·제목(모델 글)을 쓰지 않고 위치만 남긴다
// describe: writeTraceFile
//   it: 라벨은 영숫자·하이픈만, <dir>/lecture-notes-<라벨>.json에 쓴다
//   it: 이상한 라벨은 거부한다

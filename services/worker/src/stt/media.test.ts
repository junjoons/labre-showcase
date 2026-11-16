// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 4개
//   it: ADTS를 -c copy로 m4a에 감싸고 길이를 재며, 두 take를 이어 붙이면 길이가 더해진다
//   it: AAC가 아닌 바이트는 디코딩 실패(upload_mismatch)다
// describe: 실행기 오류
//   it: 실행 파일이 없으면 MediaToolError(워커 문제)이고 경로를 싣지 않는다

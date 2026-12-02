// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 15개
// describe: upload_file
//   it: 첨부 파일은 카드 없이 Storage에서 받아 올린다(D-301, 제출 버튼에서 묻는다)
//   it: 임시 파일은 정리하면 모두 사라진다
//   it: 작업 중 만든 파일은 generated로 등록해야 올릴 수 있다
//   it: 다른 작업·다른 사용자·없는 file_id는 승인해도 거절한다
//   it: 경로 모양의 file_id는 입력 검증에서 거절한다
//   it: 행의 경로가 이 작업 접두사를 벗어나거나 상위로 오르면 없는 파일이다
//   it: 입력에 경로나 알 수 없는 키를 더하면 거절한다
//   it: 페이지에 없는 칸이나 바뀐 파일은 올리지 않는다
//   it: 신뢰 호스트 밖 페이지에서는 그 작업의 파일도 카드를 거친다(D-301 보안 리뷰, 페이지 JS가 change 이벤트로 읽어 감)
//   it: 도구 정의는 file_id와 field_ref만 받는다
// describe: PolicyContext.taskFiles
//   it: 이 작업의 attached·generated만 정확히 넣고 나머지는 넘겨받기로 보낸다
// describe: PolicyContext.generatedFiles
//   it: 생성한 파일의 업로드만 AI가 쓴 과제의 제출이고 첨부 파일은 기존 등급이다

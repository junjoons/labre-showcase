// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 6개
// describe: runTask upload_file 연결
//   it: deps.files를 주입하면 upload_file 도구를 열고 승인 뒤 setInputFiles로 올린 다음 임시 파일을 지운다
//   it: 모델이 쓴 목표 글의 주소(요청 도메인)는 업로드를 카드 없이 열지 않는다(D-303 S1)
//   it: 업로드 뒤 작업이 실패로 끝나도 임시 파일은 정리한다
//   it: sha256이 맞지 않으면 setInputFiles를 부르지 않고 올리지 않는다
//   it: deps.files가 없으면 upload_file 도구를 열지 않는다

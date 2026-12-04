// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 13개
// describe: 요청 단계 전이 (D-377)
//   it: 단계는 여섯 개다
//   it: %s → %s 허용
//   it: %s → blocked는 block 네 칸과 함께 허용
//   it: blocked → %s 재시도 허용
//   it: 불가능한 전이는 거절한다
//   it: done 뒤에는 어디로도(done 자신과 blocked 포함) 가지 않는다
//   it: 같은 단계를 다시 쓰는 것은 멱등이고, 단계가 비어 있으면 어디서든 시작한다
//   it: blocked로 갈 때 block 칸이 비거나 모자라면 거절한다
//   it: blocked가 아닌 단계에는 block을 싣지 못한다
// describe: readingRecorder: 요청 id의 작업 행에 reading_fresh를 쓴다
//   it: 단계가 비었거나 blocked(재시도)면 쓴다
//   it: 진행 중이거나 끝난 요청의 단계는 되돌리지 않고, 행이 없으면 만들지 않는다

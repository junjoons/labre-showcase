// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 12개
// describe: parseBoardList
//   it: 고정글 포함 첫 페이지 전체 idx를 읽는다
// describe: collectBoard
//   it: 처음에는 전부 새 글, 다시 돌리면 변화 없음
//   it: 상단 고정글이 날짜순이 아니어도 목록에 없던 idx만 새 글로 본다
//   it: 본문 해시가 바뀌면 수정으로 감지한다
//   it: LabreBot UA를 쓴다
//   it: enabled=false는 요청 없이 건너뛴다
//   it: robots.txt가 막으면 목록을 가져오지 않는다
//   it: robots.txt가 일부 글만 막으면 그 글은 건너뛴다
// describe: robotsAllows
//   it: LabreBot 그룹이 *보다 우선, 더 긴 Allow가 이긴다

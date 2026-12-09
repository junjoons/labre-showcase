// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 9개
// describe: D-581 권한 표 옛 셀 변경 감시선
//   it: ① 옛 셀 전부가 지금 표에 같은 기대값으로 있다
//   it: ② 옛 셀에 없는 새 셀은 ringOn과 D- 번호와 entry:tool:variant 꼴 id를 갖는다
//   it: ③ 표의 id가 중복되지 않고 옛 셀 줄의 id도 중복되지 않는다
//   it: ④ 이 파일 머리에 LEGACY_CELLS 변경 규칙 주석이 있다
// describe: D-581 시험 약화 감시(소스 글 개수)
//   it: ⑤ ${file}: skip·only·todo·억제 주석이 ${limit.suppress}개를 넘지 않는다
//   it: ⑤ ${file}: it( test( 호출이 ${limit.minCalls}개 아래로 줄지 않는다
//   it: ⑥ 동치성 시험이 ringOn 없는 셀에 링 안·밖 결과가 같음을 요구한다

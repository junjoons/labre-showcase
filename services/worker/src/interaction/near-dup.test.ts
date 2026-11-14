// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 11개
// describe: normalizeSentence
//   it: 자리는 종류:번호로, 공백·문장부호·ㅎㅋ~^는 지운다
// describe: nearSame: 같은 턴 반복(거름)
//   it: %s ~ %s
// describe: nearSame: 진짜 답은 남긴다
//   it: %s !~ %s
//   it: 비교할 글이 남지 않는 문장(웃음만)과 한두 글자는 같다고 보지 않는다
// describe: withoutRepeats
//   it: 거의 같은 문장만 빼고, 남은 게 없으면 null, 하나도 안 빠지면 그대로
//   it: {{list}} 문장은 견주지 않는다(같은 목록 막기가 맡는다)
//   it: sentencesOf는 줄과 문장 끝에서 나눈다

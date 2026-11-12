// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 11개
// describe: 같은 목록 기본 막음(D-96)
//   it: (a) 같은 기간 두 번째 호출이 13초 뒤면 카드 1개, same_as_last_shown·nothing
//   it: (b) show_again: true면 카드 2개
//   it: (c) 내용이 바뀌었으면 카드 2개
//   it: (d) 31분 뒤면 카드 2개
//   it: (e) 학생 글이 "다시 보여줘"여도 show_again이 없으면 막는다
//   it: (f) LABRE_WORD_GATES_ON=show_again이면 D-61 동작: 낱말이 있으면 다시 올리고 없으면 막는다
//   it: (g) 출결도 막고, show_again이면 올린다
//   it: (h) 막은 턴에 모델이 말하지 않으면 mustSay 한 줄이 나간다
//   it: (i) 같은 턴 같은 입력은 합친다
//   it: 도구 입력 스키마에 show_again이 있고 설명에 한 문장이 있다

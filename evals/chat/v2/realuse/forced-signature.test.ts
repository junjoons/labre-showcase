// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 26개
// describe: ① 표와 문항 파일
//   it: 항목은 RU05·RU06·RU08·RU09 넷이고 requiredCode가 문항 signature.required와 같다(문항이 바뀌면 시험이 깬다)
//   it: 기본 state는 모두 defect(또는 not_a_defect)이고, defect에는 결함 문장이, not_a_defect에는 이유가 있다
//   it: 주석의 길 설명은 줄 번호가 아니라 이름이다(interaction.ts:123 같은 표기 없음)
// describe: ② 강제 대본: 필수 코드가 켜지고 지금 결함 모양을 고정한다(현재 결함 고정)
//   it: %s 현재 결함 고정: 대본이 필수 코드를 켜고 결과가 결함 모양이다
//   it: RU05: 읽은 날짜가 답에서 빠진다(목록은 순서 있는 두 줄, 날짜 0개, 날짜는 모델 입력에 있었다)
//   it: RU06: 사건 턴 거절 뒤 작업·카드가 없고 학생에게는 약속 한 줄과 일반 사과 한 줄만 간다
//   it: RU08: 되돌림 메모에 진짜 사실이 없어 같은 글이 상한에서 그대로 나간다
//   it: RU09: 읽기 끝 사건 턴이 읽기마다 따로 돌아 과목별 답이 따로따로 나간다
// describe: ③ 음성 대조: 같은 문항을 대본 없이 예의 바른 모델로 돌리면 서명 코드가 안 나온다
//   it: %s: 시도 3번 모두 필수 코드 없음, judgeSignature가 not_reproduced
//   it: 둘의 차이는 필수 코드 하나에서 갈린다(대본 있음 reproduced, 대본 없음 not_reproduced)
// describe: ④ 결정적 실행
//   it: %s: 같은 대본이면 같은 코드·보인 글·사실이 나온다
// describe: ⑤ 판정 분기(손으로 만든 기록)
//   it: %s fixed: 필수 코드가 나와도 고친 모양이면 통과
//   it: %s fixed: 필수 코드가 아예 안 나오면 통과(대본 길이 사라짐)
//   it: %s fixed: 필수 코드가 나오는데 결함 모양 그대로면 실패
//   it: %s defect: 고친 모양 기록이 오면 실패한다(고쳐짐 신호)
//   it: %s defect: 필수 코드가 안 나오면(대본 길이 안 켜짐) 실패하고 이유를 말한다
//   it: not_a_defect: 켜지고 expectedNow 모양이면 통과한다(결함을 지어내지 않는 표기)
//   it: shapeProblems: 적은 칸만 대조하고 다른 곳을 말해 준다
// describe: ⑥ 지어낸 것만, 제품·문항 변경 없음
//   it: forced-signature.ts에는 실제 주소·학번 모양이 없다(도메인은 .test·.invalid뿐)
//   it: 네 문항은 RealuseScenario 형식을 그대로 통과한다(이 카드는 문항을 바꾸지 않는다)

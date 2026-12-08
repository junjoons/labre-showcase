// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 14개
// describe: --exp 인자 풀이·거절
//   it: 없으면 null이고 다섯 이름·all은 스위치로 풀린다
//   it: 모르는 이름·옛 D-454 이름·빈 값은 오류다
// describe: kit.exp → createInteraction
//   it: 켠 스위치만 exp로 넘기고 끄거나 없으면 exp 칸이 없다(exp.* 코드 0개)
// describe: D-530 달력 사실 블록 평가 연결
//   it: 링 안(principles) 모델 요청 context에 달력 사실 블록이 있고 링 밖에는 없다
// describe: 러너 main: 요약 JSON·답 폴더 이름 꼬리·숨김 묶음
//   it: --exp를 켜면 요약 JSON exp 칸과 답 폴더·요약 이름 꼬리(-exp-<이름들>)가 남는다
//   it: --exp all은 다섯 이름을 안정된 순서로 꼬리와 요약에 남긴다
//   it: --exp가 없으면 이름과 결과 파일 모양이 지금과 같다(exp·tokens 칸 없음)
//   it: 숨김 묶음(--set realuse-holdout)도 --exp를 받고 출력은 지금처럼 개수만이다
// describe: 옛 저장 폴더를 읽는 도구가 새 꼬리 이름도 읽는다
//   it: compare(readAnswers·pairTurns), answersDir·loadAnswers, arm-compare가 새 -exp- 꼬리 폴더를 읽는다

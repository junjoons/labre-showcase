// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 25개
// describe: gate 종료 코드와 예약(D-352)
//   it: ① 예약 상한에 닿아 장면을 건너뛰면 3
//   it: ② 치명 1건이면 3
//   it: ③ 중대 항목 하한 미달이면 3
//   it: ④ 전부 통과·complete면 0, 오류·complete:false면 3
//   it: ⑤ --set dev는 같은 실패(건너뜀)에도 0
//   it: ⑥ gate 예약은 턴 수 x 0.03 x 1.3, dev는 그대로
// describe: --set gate(D-348)
//   it: gate를 받아들이고 장면 id가 loadGate() 결과와 같다
//   it: dev·holdout는 그대로 받고 알 수 없는 값은 거절한다
//   it: 예상 비용이 [금액 가림]를 넘으면 거절한다
// describe: --adaptive-k(D-423)
//   it: 인자 읽기: 기본은 꺼짐, 값 검사
//   it: ⑫ --plan에 --adaptive-k를 주면 최대·최소 호출 수와 비용 범위가 나온다
//   it: 인자 없이 --plan은 기존 출력 그대로(adaptive 칸 없음, count·usd 같음)
//   it: 주 상한에 닿으면 계획에서 비핵심이 빠지고 이유가 나온다(가짜 요약 파일, live-budget.json은 읽지 않음)
//   it: 첫 시도가 통과하지 못하면 거기서 멈추고 passk·제외율·savedAt이 요약에 남는다
//   it: --exclude로 지정한 시도는 돌리지 않고 제외로 세며 통과로 세지 않는다
// describe: 서명 k=3 보고와 요약(D-437)
//   it: 감싸개 인자로 문항을 3번 돌면 요약에 signatureK3와 보고 줄이 나온다
//   it: ⑨ 시도 하나짜리 기존 실행은 요약·출력이 그대로이고 점수의 signature 칸 형식도 같다
// describe: 통과 한 줄(D-438 ⑦)
//   it: realuse 실행 로그에 통과 한 줄이 정확히 한 번 나오고 접두어가 주 점수 기준이다(D-465)
//   it: k>1이면 줄 끝에 k=3이 붙고 문항 단위로 센다
//   it: realuse가 아닌 묶음(dev)에는 이 줄이 없다

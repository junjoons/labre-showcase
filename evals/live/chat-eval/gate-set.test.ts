// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 11개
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

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 19개
// describe: 핵심 문항 상한 검사
//   it: ⑨ 핵심에서 modelCalls가 상한을 넘으면 문항 실패, 상한 이하면 통과
//   it: ⑨ browserJobs·productCostUsd도 검사한다
//   it: ⑨ 기록 칸이 null이거나 없으면 검사하지 않고 ceiling_unknown만 남기며 pass는 그대로
//   it: ⑨ 비핵심 문항은 상한 검사를 하지 않는다
//   it: 상한 파일이 없거나 그 문항 칸이 없으면 건너뛴다(ceilings 칸도 없음)
//   it: 상한에 없는 항목은 검사하지 않는다
// describe: 상한 계산 deriveCeilings
//   it: ⑩ 모범 기록이 있으면 그 2배
//   it: ⑩ 모범 기록이 없으면 실측 중앙값의 2배(짝수 개는 가운데 둘 평균, 올림)
//   it: ⑩ null 값은 빼고 세며 전부 null이면 그 항목은 상한을 두지 않는다
// describe: 상한 파일 읽기
//   it: 파일이 없으면 null, 있으면 문항 id별 상한
//   it: 저장소의 ceilings.json은 문항 id와 숫자만 담는다
// describe: 판정자 상한 읽기
//   it: ⑫ 파일이 없거나 judge 칸이 없으면 코드의 기본값을 쓴다
//   it: judge 칸이 있으면 그 값을, 숫자가 아니거나 음수인 칸은 기본값을 쓴다
//   it: judge 칸이 있어도 문항별 상한 읽기·검사는 그대로다
//   it: 저장소의 ceilings.json judge 칸은 양의 숫자 셋이고 문항 상한 칸은 판정자 때문에 바뀌지 않았다

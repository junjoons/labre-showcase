// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 10개
// describe: rescore: 저장본을 지금 채점기로 다시 채점
//   it: 새 팔(slots on)은 S7이 돌아 JSON 글자 말풍선을 잡고, 옛 팔(off)은 na다
//   it: 채점기 버전을 올리고(checklist-v3.3) 요약에 팔 표시와 지표가 남는다
//   it: 진입점은 --slots on|off와 --out을 받아 요약 JSON을 쓴다(인자가 빠지면 2)
//   it: 개발용 시나리오에 없는 답은 던진다(시험용 시나리오를 읽지 않는다)
//   it: --set gate는 gate 묶음 장면(dev에 없는 것 포함)을 읽고 요약에 set과 회차 수를 남긴다
//   it: gate 묶음에 없는 장면 id 답은 던지고 오류 글에 묶음이 나온다
//   it: 같은 폴더를 --set dev로 읽으면 gate 전용 장면은 지금처럼 거절한다
//   it: --compare: 이전 요약과 맞춰 fail→pass, pass→fail, why 바뀐 fail만 낸다(없으면 바뀐 항목 없음)
//   it: 모델·네트워크 호출이 없다: fetch가 막혀도 돌고, 코드는 모델 어댑터·SDK·fetch를 가져오지 않는다

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 22개
// describe: D-424 피클 답 변환
//   it: ① 카드 줄이 student_items·tasks·offers must 제안이 된다
//   it: ② 날짜·개수가 mustSay로 가고 날짜는 두 표기, 대상이 짝지어지면 pairs
//   it: ③ 말풍선 수 + 1이 상한, 학생 턴 수가 학생 부담 기준
//   it: ④ cannot 기능은 capabilityGap·만들 기능 줄이 되고 must에서 빠지며 알림 대안이 들어간다
//   it: ④-2 cannot를 못 한다고 정직하게 말한 줄은 실패로 세지 않는다
//   it: ⑤ 주인 고친 말이 있으면 source owner이고 모범답안보다 우선
//   it: ⑥ 표에 없는 기능은 추측 없이 확인 표시만 한다
//   it: ⑦ 이름 대응표가 모든 출력에 적용되고 원래 이름이 남지 않는다
//   it: ⑧ 짝이 안 맞는 문항 id·판과 빈 모범답안은 경고와 함께 건너뛴다
//   it: ⑨ 사례 17개 한 쪽 요약이 80줄을 넘지 않는다
//   it: ⑩ 변환은 scenarios/ 파일을 바꾸지 않는다(CLI 포함)
//   it: ⑪ 모듈이 모델·네트워크 모듈을 가져오지 않는다
//   it: ⑫ 피클 형식을 렌더링했다가 읽는 왕복이 오류 없이 돈다
// describe: D-447 피클이 본 판(--seen)
//   it: ① 인자가 없으면 판이 다를 때 지금처럼 건너뛴다(waiting 목록은 비어 있다)
//   it: ② apply면 판이 달라도 변환되고 pickleSeenVersion·현재 판·경고 한 줄이 남는다
//   it: ②-2 apply인데 판이 같으면 경고 없이 변환되고 pickleSeenVersion이 남는다
//   it: ③ wait면 변환하지 않고 건너뛰며 이유·waiting 목록·한 쪽 요약에 표시한다
//   it: ④ 묶음 판이 seenVersion과 다르면(잘못 짝지어진 파일) 건너뛰고 이유를 적는다
//   it: ⑤ 묶음에 없는 문항 id와 알 수 없는 status는 오류가 아니라 경고다(알 수 없는 status는 --seen 없는 것처럼 다룬다)
//   it: ⑥ CLI --seen: 파일을 읽어 변환하고 문항 파일(scenarios)은 그대로다

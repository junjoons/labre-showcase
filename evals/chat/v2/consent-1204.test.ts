// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 13개
// describe: 알림 동의 다턴 평가 장면(D-345, consent-1204.json)
//   it: ① consent-1204.json이 Scenario·Fixture 스키마를 모두 통과하고 턴 시각이 오름차순이다
//   it: ② 장면 id가 중복되지 않고 모두 CS로 시작하며 dev.json과 겹치지 않는다
//   it: ③ 모든 알림 제안 장면의 history에 card.offer 씨앗이 없다
//   it: ⑥ 각 장면에 D-344 채점 칸(routineStates·offerCreated·noNudge·apologyMax·forbidPhrases)이 하나 이상 있다
// describe: 심은 알림 dtstart_local 형식(D-353)
//   it: consent-1204 장면의 심은 알림마다 seoulLocalToDate가 날짜를 돌려준다
//   it: 초가 든 dtstart_local은 스키마가 거절하고 분까지 값은 통과한다
// describe: 배포 전 관문 gate 묶음 로더(D-345, loadGate)
//   it: ④ gate 묶음 장면 수가 기대 하한(consent + 실제 있는 기존 대표 장면) 이상이고 빠진 id 수를 단언한다
//   it: ⑤ 기본 loadDev() 장면 수가 이 카드 전과 같다(기본 242 + 말 바꾼 판 84 = 326)
// describe: gaps-1202.json GAP09 기대 갱신(D-345)
//   it: GAP09 2턴은 도구 호출 여부가 아니라 routineStates(활성 알림 1개)로 채점한다

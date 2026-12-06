// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 12개
// describe: ① 표 구조와 지어낸 문장 규칙
//   it: 최소 14줄이고 마감 쓰기와 알림 쓰기가 모두 들어 있으며, id는 중복 없다
//   it: 줄마다 principle·studentTurns·script·state·expectedNow·expectedWhenFixed가 채워져 있다
//   it: 고정 시각은 2026-12-05(토) 서울 시간이고, 표 파일에는 실제 URL·학번 모양이 없다
// describe: ② 원칙 표 실행(운영 createInteraction + 대본 가짜 모델)
//   it: skipped 줄이 있으면 모두 이유(파일·함수·무엇이 막는지)가 적혀 있다
// describe: ③ 판정 분기와 요약 함수(AC4)
//   it: defect 줄은 저장 안 됨이면 통과하고, 사유 코드가 무엇이든 판정에 영향을 주지 않는다
//   it: defect 줄이 저장되기 시작하면 고쳐짐 안내 글과 함께 실패한다
//   it: fixed 줄은 날짜·시각·제목이 정규화 뒤 같으면 통과하고, 다르면 실패한다
//   it: summarizeByPrinciple은 원칙별 결함·고쳐짐·건너뜀 줄 수를 합산한다
//   it: 정규화 도우미: UTC ISO를 서울 날짜·시각으로 바꾸고 제목 공백·NFC를 맞춘다

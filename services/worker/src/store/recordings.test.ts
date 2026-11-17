// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 10개
// describe: 녹음 저장소(029, service_role)
//   it: claim_recordings RPC로 집고 행 모양을 맞춘다
//   it: D-218 올리기 시작 시각은 031 열, 없으면 created_at, 그것도 없으면 null
//   it: D-218 진행 중 받아쓰기는 그 학생의 transcribing 행만 읽고 uuid가 아닌 id는 거부한다
//   it: update는 updated_at을 붙이고 uuid가 아닌 id는 거부한다
//   it: 조각 목록은 버킷 recordings의 그 녹음 접두사이고 폴더(raw/)는 빼며 쪽을 넘겨 읽는다
//   it: 내려받기는 파일로 쓰고 바이트 수를 돌려주며 우리가 만든 경로 꼴만 받는다
//   it: 원본 JSON은 raw/ 아래에 덮어쓰기로 올리고 조각 지우기는 100개씩
//   it: 구간은 지운 뒤 500개씩 넣는다
//   it: 오류에는 동작 코드만 싣는다(응답 본문 없음)

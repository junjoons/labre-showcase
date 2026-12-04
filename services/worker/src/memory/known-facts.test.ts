// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 18개
// describe: renderKnownFacts(D-363)
//   it: 결정적: 입력 순서가 달라도 같은 글·같은 version
//   it: external·model_inferred 값은 소제목 아래 태그 안에만 나온다
//   it: 값의 꺾쇠·줄바꿈은 한 줄·안전 글자로
//   it: 비밀·민감 값은 빠지고 사유 코드만 남는다
//   it: 마감은 안 지난 것 중 가장 가까운 5개만
//   it: 블록이 상한을 넘으면 오래된 deadline.student부터 빠진다
//   it: 사실이 없으면 빈 블록
// describe: 교수 이메일 칸 렌더(D-404)
//   it: student_said·card_pick은 주소 그대로 나온다(출처 한글 표시 포함)
//   it: external은 unconfirmed_notes 아래에만 나온다
//   it: 개인 도메인 이메일은 빠지고 secret.contact 코드가 남는다
//   it: model_inferred·code_computed 행은 빠진다
//   it: 과목 칸에 전화번호·두 번째 이메일이 섞이면 사실 전체가 빠진다
//   it: 과목 칸의 지시 글은 데이터로만, 꺾쇠는 전각, 한 줄
//   it: 외부 글의 개인 도메인 주소는 빠진다
//   it: 라벨만 바꾼 입력은 예외를 받지 않는다
//   it: 결정적: 같은 입력은 같은 글·같은 version

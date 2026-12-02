// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 13개
// describe: 사유 코드 표 (D-275 1)
//   it: 코드 열 개가 모두 사실 한 줄과 다음 일을 가진다. 사실 줄에는 내부 낱말·숫자·주소가 없다
//   it: '로그인이 풀렸어요'·'다시 로그인해 주세요' 같은 틀린 말이 사실 줄에 없다
//   it: student_must_act는 2차 인증·캡차·그 밖 넘겨받기가 열려 있을 때만 true다
// describe: 마지막 로그인 → 사유 (D-275 2)
//   it: 학번 선택에서 멈춘 결과(pick_multiple·undecided)는 affiliation_pick이다. 성공했으면 아니다
// describe: 작업 상태 → 사유 (D-275 2 나)
//   it: waiting_approval은 approval_wait
//   it: waiting_human은 넘겨받기 요약(고정 문장)으로 정하고, 학번 선택 로그인이면 affiliation_pick이다
//   it: 작업보다 앞선 로그인 결과는 이 작업의 사유로 쓰지 않는다
//   it: failed는 로그인 결과가 먼저, 아니면 결과 카드의 고정 문장으로 정한다
//   it: 웹 작업이 학번 선택 화면에서 정하지 못해 끝난 결과 카드(고정 문장)는 affiliation_pick이다(D-277 3)
//   it: done·running·queued는 막힌 게 아니다

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 42개
// describe: ① 채점 기준이 시뮬레이터에 들어가지 않는다
//   it: 프롬프트와 입력에 endState·mustSay·signature·faults 값이 없다
//   it: 타입 우회로 채점 칸이 섞여 들어와도 createSimulator가 읽지 않는다
//   it: RealuseScenario를 통째로 넣으면 타입 오류가 난다
// describe: ② 학생 화면만 messages에 실린다
//   it: 말풍선과 카드 글만 시뮬레이터 쪽 user 칸에 실리고 학생 메시지는 assistant로 쌓인다
// describe: ③ 최대 턴 · ④ 끝 신호
//   it: 최대 턴을 채우면 모델을 부르지 않고 ###GIVEUP###
//   it: ###DONE###·###GIVEUP### 파싱
//   it: 빈 응답은 던진다
// describe: ⑤ 자체 검사 다섯 가지
//   it: (a) 길이
//   it: (b) 반말 장면의 존댓말
//   it: (c) 첫 메시지에 숨은 목표 둘 이상
//   it: (d) 라브레를 돕는 힌트
//   it: (e) 끝 신호와 일반 글이 섞임
//   it: 결함은 {turn, check, 앞 40자}로 남고 비밀 값은 가린다
//   it: createSimulator가 결함을 기록에 달고 집계한다
// describe: ⑥ 프롬프트 해시 · ⑧ 인내심
//   it: 같은 입력은 해시가 같고 persona가 바뀌면 달라진다
//   it: 결과마다 해시가 남는다
//   it: 인내심·말투·사전·도중 정정·최대 턴이 프롬프트에 들어간다
// describe: ⑦ 가짜 시뮬레이터
//   it: 목록을 순서대로 내고 끝나면 ###DONE###, complete는 부르지 않는다
// describe: 기본 complete(가짜 client로 요청 모양만 확인)
//   it: Sonnet 5.5·effort low 고정, system은 따로 나눈다
// describe: D-419 ① 빈 응답은 같은 입력으로 한 번 다시 부른다
//   it: 첫 응답이 공백뿐이고 두 번째가 정상이면 학생 말이 정상으로 나가고 재시도가 표시된다
//   it: 재시도가 없으면 retries는 빈 목록이다
//   it: 두 번 다 비면 SimulatorEmptyError(Error)를 던지고 턴 번호와 이유를 담는다
// describe: D-419 ② 출력 상한·사고 블록·잘린 말
//   it: 고른 상한은 1024로 고정이고 effort low는 그대로다(400은 사고가 다 써서 text가 빌 수 있었다)
//   it: 정상 응답은 그대로 글이다
//   it: 사고 블록만 있고 text가 없으면 빈 글과 thinking_only로 알린다
//   it: stop_reason이 max_tokens인데 text가 없으면 상한을 다 쓴 것(cap_exhausted)
//   it: stop_reason이 max_tokens인데 text가 있으면 잘린 말(truncated)로 알린다
//   it: 빈 응답 이유(사고만·상한 소진)가 재시도 표시에 그대로 남는다
//   it: 잘린 말은 쓰지 않는다: 결함 truncated로 표시하고 한 번 다시 불러 정상 말을 쓴다
//   it: 두 번 다 잘리면 잘린 말을 보내지 않고 SimulatorEmptyError
// describe: D-431 시뮬레이터 결함 줄이기(프롬프트 쪽, 검출은 그대로)
//   it: 새 프롬프트는 첫 말 목표 하나와 숨은 사실 흘리기 금지를 분명히 담는다
//   it: strict: 부탁 둘이 든 첫 말과 숨은 사실을 흘리는 말은 여전히 결함으로 검출된다

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 27개
// describe: resolveExp 풀이·거절·안정된 순서
//   it: 없거나 비어 있거나 false뿐인 객체는 다섯 모두 꺼짐이다
//   it: 다섯 이름 각각과 쉼표 목록을 정확히 푼다
//   it: all은 다섯을 모두 켠다
//   it: expNames·expSuffix는 입력 순서·중복과 무관하게 안정된 순서로 돌려준다
//   it: 모르는 이름(옛 D-454 이름·프로토타입 키 포함)과 빈 값은 오류다
//   it: expCode는 exp.<이름> 꼴을 돌려준다
//   it: 머리말 안내와 환경 변수 미읽음을 소스에서 확인한다
// describe: exp가 꺼져 있거나 입력을 바꾸지 않을 때 기본 동작 불변
//   it: 의도한 변경(D-530): 원칙판이 켜지면 context의 todayLine이 달력 사실 블록으로 바뀐다. exp 없음·빈 객체·모두 꺼짐·모두 켜짐(아직 입력 변경 없음)의 요청과 답이 글자 하나 같고 exp.* 로그가 0개다
// describe: 운영 조립은 기본 exp·expFor를 넘기지 않고 LABRE_EXP=owner일 때만 주인 한정 expFor를 넘긴다 (D-504)
//   it: LABRE_EXP가 env에 없으면 process.env에 스위치 이름을 모두 켜도 exp·expFor 둘 다 없다
//   it: LABRE_EXP=owner와 LABRE_SELF_USER_ID가 있으면 createWorker는 exp 대신 주인 한정 expFor만 넘긴다
//   it: D-504 학생별 스위치 사용처(toolSpecsFor·converse·appendQuietMemory·turnEnd·routineTurnOf·handleEvent·eventTurn·wakeUser/wakeTurn) 전부 학생별 풀이이고 interaction.ts 코드에 전역 exp. 참조가 0곳이다
// describe: D-504 주인 계정만 새 판 켜기(expFor + LABRE_EXP=owner) AC4 (가)~(사)
//   it: (가)(나)(다) LABRE_EXP 없음 = 모두 기준 바이트, LABRE_EXP=owner = 주인만 원칙판·사실판·짧은 도구 설명·exp 코드, 같은 인스턴스 다른 학생 = (가)와 같은 바이트·exp 코드 0개
//   it: (라) 같은 인스턴스의 사건 차례(읽기 끝·작업 끝·깨움)와 깨움 대상 루프(tick)에서도 주인만 사건 글 사실화·도착분 묶기·안전망 깨움이 켜지고 다른 학생은 꺼진다
//   it: (마) LABRE_EXP=owner인데 LABRE_SELF_USER_ID가 없거나 비면 undefined(모두 꺼짐)다
//   it: (바) LABRE_EXP가 owner가 아닌 값(on, all, 빈 값 등)이면 모두 꺼짐이고 사유 코드 worker.exp_env_ignored가 남는다
//   it: (사) deps.exp와 deps.expFor를 같이 주면 오류로 던진다
//   it: AC3 한 차례 안에서는 expFor가 바뀌어도 스위치 값이 흔들리지 않는다
// describe: D-530 달력 사실 블록(주인 링 안만)
//   it: 링 안 학생 차례: context에 블록이 있고 todayLine은 오늘 줄로 대신한다(중복 없음)
//   it: 링 밖 context는 지금과 같은 바이트(todayLine 그대로, 블록 없음)
//   it: 블록에는 학생 글이 섞이지 않는다
//   it: 다시 시도 차례(모델이 wait만 낸 뒤)에도 블록이 들어간다
//   it: 블록이 말풍선으로 새지 않는다(말풍선은 모델이 낸 글 그대로)

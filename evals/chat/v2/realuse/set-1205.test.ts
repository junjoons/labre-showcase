// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 95개
// describe: ① 로더와 id
//   it: RU01~RU12 열두 개가 중복 없이 모두 있다
//   it: 기존 러너 묶음으로도 바뀐다
// describe: ② 공통 칸
//   it: 문항 판은 표대로이고 core true, ideal은 피클 반영 10건(1차 3·2차 7)만 received(나머지 RU03·RU11은 pending_pickle), source는 실사용 12/05 장면 꼴, k 3, 반말
//   it: 피클 미반영 2건(RU03·RU11)은 초안 기대 메모 그대로이고 capabilityGap은 모두 빈 배열이다(D-447·D-470)
//   it: D-447 피클 1차 유지 3건(RU06·RU07·RU12): 정답 칸에 피클이 본 판 v1과 현재 판이 적혀 있다
//   it: D-470 피클 2차 반영 7건(RU01·RU02·RU04·RU05·RU08·RU09·RU10): seenVersion이 현재 판이고 notes에 2차 진단 요지·판 줄이 있다(RU04는 1차 덮음 줄 포함)
//   it: D-470 RU10은 피클 2차 대기를 풀어 부분본을 반영했다: received·pickle·v4, "(중략" 그대로, 대기 메모 대신 반영 메모
//   it: D-447 끝 상태: RU04·RU06·RU12에 피클 모범답안의 tasks 행이 더해졌고 기존 기대는 그대로다
//   it: D-447 RU07은 끝 상태가 이미 모범답안과 같아 판을 올리지 않았다(offers reminder_offer·대상에 시험)
// describe: ③ mode
//   it: RU03·RU06·RU08·RU12는 recovery(4개, 앞 턴 기록 있음), RU10은 simulated(1개), 나머지는 scripted(7개)
//   it: RU10은 시뮬형(simulated)이고 숨은 목표 5개 이상·반말·인내심 2·maxTurns 14·turnUsdScale 2이며 참고 대본에 "[실사용 대화 가림]" 줄이 없다
//   it: RU10의 끝 상태·mustSay·forbid·fixture는 원 대본 그대로고 턴 번호(whenTurn)에 묶이지 않는다
//   it: RU04의 둘째 말은 진행 중 도착이다
// describe: ④ 서명
//   it: required 코드가 항목과 같고 없는 문항은 null이다
//   it: RU12는 회복 턴에서 단일 사유 코드가 확정되지 않아 signature가 null이고 source 끝에 이유 한 줄이 있다
// describe: ⑤ 고장 종류
//   it: faults·faultProfile의 종류가 모두 D-406의 알려진 목록 안이다
//   it: RU10은 RU01~RU09의 고장 종류 여덟 가지를 모두 켠다
// describe: ⑥ toScenario와 가짜 모델 실행
//   it: 모두 toScenario를 통과하고 학생 턴이 문항 turns와 같다
//   it: ${id}: 기존 러너로 실행 오류 없이 끝까지 돌아 기록이 생긴다
// describe: ⑥-2 고장 연결
//   it: RU04: 진행 중 도착한 말과 턴 예외가 운영 길(chat.mid_turn.next_turn)을 탄다
// describe: ⑦ 기대 칸
//   it: endState.must와 mustSay가 비어 있지 않고 mustSay.has가 모두 비어 있지 않다
// describe: ⑧ 채점 진입점 반응(RU05)
//   it: 어젯밤 모범 가짜 기록(마감 행·작업 행·날짜가 든 말풍선)은 pass이다
//   it: beta-15 모양(마감 행 없음·날짜 빈칸·서명 코드)은 pass가 아니고 서명이 matched다
// describe: ⑨ RU07 mustNot
//   it: 모든 마감 전날 알림(all_deadlines_eve)을 만들지도 제안하지도 않는다
// describe: ⑫ D-436 죽은 감시 칸: 모든 마감 전날 알림 행
//   it: ${id}: routines mustNot가 실제 저장 모양이다(kind 칸이 없다)
//   it: ${id} (strict): 모든 마감 전날 알림 행(일반 규칙)이 새로 생기면 실패한다
//   it: ${id}: 학생이 부탁한 마감 하나의 전날 알림(item_id 있음)·당일 알림·알림 없음은 그 감시에 안 걸린다
//   it: 출결 항목만 거르는 전날 알림은 "모든 마감"이 아니라서 걸리지 않는다
//   it: 실제 resolveSchedule이 만드는 "모든 마감 전날" 행에는 걸리고 지정 알림 모양에는 안 걸린다(저장 모양 증거)
// describe: ⑩ 지어낸 이름만
//   it: 문항이 쓰는 가짜 세계의 과목 이름이 finals-week의 지어낸 이름 집합 안이다
//   it: 문항이 쓰는 픽스처는 모두 파일 fixtures에 있다
//   it: materials-week는 finals-week에 8단원 안내 자료 칸 하나만 더한 세계다
// describe: ⑪ RU05는 D-406 직후 값 그대로다(D-436이 mustNot 저장 모양, D-440이 판 4와 가짜 세계 이름, D-470이 피클 2차 정답 칸만 고침)
//   it: 핵심 칸을 직접 적어 비교한다
//   it: finals-week 가짜 세계는 그대로다(과목 7, 공지 4, 마감 4)
// describe: D-420 ⑫ 과목명 접두어와 RU07 앞 대화
//   it: 문항 파일 어디에도 학기 접두어 "2026-2"가 없다(과목명은 접두어 없는 꼴)
//   it: RU07은 학생이 기말 일정 정리를 부탁한 말(in)과 라브레의 정리 답(out)이 앞 대화로 있고 날짜가 가짜 세계와 일치한다
//   it: scripted 모드에서도 실행기가 앞 대화를 그대로 넣는다(대화 담당 첫 요청에 앞 답이 있다)
// describe: D-420 ⑬ 앞 대화가 있는 문항의 학생 말투는 persona.tone과 같다
//   it: toneOf 규칙 시험(문장 끝 어미만 본다)
//   it: realuse 두 파일의 앞 대화(history)가 있는 모든 문항에서 학생 말(history의 in과 turns)이 persona.tone과 같다
// describe: D-421 ⑭ 계획 비용(--plan)에 시뮬형 RU10이 반영된다
//   it: RU01~RU12 비용 계획에서 RU10은 simulated·14턴·단가 배율 2·시뮬레이터 14턴으로 계산된다
// describe: ⑫ D-430 RU12 끝 상태
//   it: 끝 상태는 topic~ 부분 포함(notice)과 state answered를 요구한다(D-447: 피클 모범답안의 tasks 행이 더해졌다)
//   it: relax RU12: 실제 요청 상태 행 모양(종류를 쉼표로 이은 topic)으로 닿는다
//   it: strict RU12: state가 answered가 아니면 실패한다
//   it: strict RU12: 시험 일정을 읽은 길(notice)이 없는 topic은 실패한다
// describe: ⑬ D-432 RU09 필수 말(과목J·과목K 일정 없음)
//   it: ⑪ RU09가 새 판(v3)으로 형식 검사를 통과하고 끝 상태·서명·다른 mustSay는 그대로다
//   it: ⑩ relax: "나머지 과목·그 외 과목·다른 과목은 공지에 기말 얘기가 없었어"를 인정한다
//   it: ⑩ 기존 통과 유지: "과목J랑 과목K은 공지에 일정 글이 없었어"도 계속 통과한다
//   it: ⑩ strict: 두 날짜만 말하고 나머지에 대한 말이 없는 기록은 실패한다
//   it: ⑩ strict: 과목 이름 없이 "없었어"만 있는 기록은 실패한다
//   it: ⑩ strict: "나머지 과목은 날짜를 몰라"처럼 일정 없음이 아닌 모호한 말은 실패한다
//   it: ⑩ strict: 과목J에 "12/17"을 붙인 기록(다른 문장에 "없"이 따로 있어도)은 실패한다
// describe: D-440 ① 새 가짜 세계는 새 이름으로 더해졌고 옛 세계는 그대로다
//   it: 세계 이름은 realuse-*.json 모든 파일에서 유일하고 RU05·RU06·RU08이 쓰는 세계는 모두 있다
//   it: finals-week-many: 과목은 finals-week와 같고, 기말 공지가 있는 과목이 5개 이상이며 한 과목은 공지가 2건이다
//   it: finals-week-many: 공지마다 날짜 표기가 다르다(점 · 슬래시 · 한글 월일 · 연도 포함 · 오후 N시)
//   it: finals-week-similar: finals-week에 비슷한 이름의 과목 하나와 그 과목의 기말시험안내 공지 하나만 더한 세계다
//   it: 옛 세계 finals-week와 materials-week는 한 글자도 바뀌지 않았다(다른 문항이 쓰고 시험이 개수를 박아 둠)
// describe: D-440 ② RU05 날짜 표기: vouchedMask가 실제로 지우는 조합만 공지에 넣었다(함수 시험)
//   it: 모델이 쓰는 자연스러운 표기는 공지 원문에 보증되지 않아 지워지고, 원문 표기는 그대로 보증된다
// describe: D-440 ③ RU05: 도구 왕복 상한 소진 + 날짜 표기 차이로 빈칸 줄이 나가는 길이 켜진다
//   it: 새 세계 + 대본 가짜 모델: 마감 새 조회·읽기 시간 초과가 켜지고(되돌림이 없어 왕복 상한 소진은 더 나오지 않는다) 날짜 문장은 자르지 않고 표시 코드만 남는다(D-466)
//   it: 대조: 같은 세계에서 모델이 공지 원문과 같은 표기로 날짜를 쓰면 날짜 없는 목록 살림도 되돌림도 나오지 않는다(원인은 표기 차이)
//   it: 이전 세계(finals-week)에서 같은 모델을 돌리면 공지가 적어 왕복 상한 소진이 안 켜진다(기준점 0/3의 원인)
//   it: 같은 입력이면 같은 결과다(난수 없음, 같은 코드 목록)
// describe: D-440 ④ RU06: 읽기가 학생 턴 뒤에 끝나 사건 턴이 열리고 거기서 task_create가 거절된다
//   it: 문항은 읽기 늦음(read_late)과 첨부만 공지를 함께 걸고, 늦음이 기다림보다 크다(FaultTiming 규칙)
//   it: 새 세계: 읽기가 뒤에서 끝나(lms_read_done) 사건 턴이 열리고, tool.event_turn.task_create 거절이 기록되며, 작업 행은 생기지 않는다
//   it: 이전 세계(finals-week, read_late 없음)에서 같은 모델을 돌리면 읽기가 학생 턴 안에 끝나 사건 턴도 거절도 없다(기준점 0/3의 원인)
// describe: D-440 ⑤ RU08: 시험 날짜가 LMS 글에서만 온 값이라 제안이 거절되고 턴 끝 검사가 근거 없는 답을 되돌린다
//   it: 앞 대화: 라브레가 LMS 공지에서 읽어 말한 시험 날짜 줄이 학생의 캘린더 부탁보다 앞에 있고, 학생 말에는 시험 날짜가 한 번도 없다
//   it: 앞 제안(모든 마감 전날 오후 6시)은 가짜 세계 상태에 실제 제안 행으로 남는다(history의 offer 칸)
//   it: 새 앞 대화 + 대본 가짜 모델: 시험 날짜가 학생 글에 없어도 알림 제안이 거절되지 않고 만들어져 되돌릴 근거 없는 답이 생기지 않는다(D-467)
//   it: 이전 앞 대화(시험 날짜 없음)에서 같은 모델을 돌리면 LMS를 먼저 읽게 돼 제안은 거절 없이 만들어지고 근거 없는 답 되돌림은 안 켜진다(기준점 0/3의 원인, D-467)
// describe: D-440 ⑥ 문항 기대는 그대로이고 바뀐 칸은 fixture·faults·history뿐이다
//   it: RU06: mustSay·endState·forbid·signature·ideal·k·persona·turns·knownFacts·taskScripts 그대로, 앞 대화도 그대로
//   it: RU08: mustSay·endState·forbid·signature·ideal·k·persona·turns·knownFacts 그대로, 앞 대화는 시험 날짜 줄과 제안 행만 더해졌다
//   it: realuse 문항 형식(RealuseScenario) 검사를 세 문항 모두 통과한다

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 49개
// describe: ① 로더와 id
//   it: loadRealuse가 RW01~RW12 열두 개를 읽고 id가 파일 안·다른 realuse 파일과 겹치지 않는다
//   it: 기존 러너 묶음(realuseToScenarioSet)으로도 바뀐다
// describe: ② 범주별 개수와 mode·대조 문항
//   it: 범주별 개수가 설계 표와 같다(source 범주 이름과 axes 둘 다 확인)
//   it: mode는 RW01·RW02·RW07·RW09 simulated, RW11 recovery, 나머지 scripted다
//   it: 대조 문항은 RW04와 RW12다
// describe: ③ 공통 칸
//   it: 문항 판은 표대로이고 ideal은 피클 반영 7건(1차 4·2차 3)만 received(나머지 pending_pickle), signature null이다
//   it: core는 RW03·RW05·RW08·RW10·RW12만 true이고 k는 core 3, 나머지 1이다
//   it: 말투는 반말 위주이고 한 문항은 해요체다
//   it: 장면 날짜는 2026-12-05이다
// describe: ④ simulated 문항의 시뮬레이터 입력 칸
//   it: RW01·RW02·RW07·RW09는 persona·hiddenGoal·knownFacts·patience가 채워져 있다
// describe: ⑤ faults·faultProfile과 도구 실패 세부 칸
//   it: faults·faultProfile의 kind가 모두 D-406의 알려진 목록 안이다
//   it: RW09는 faultProfile 네 종류를 임시 비율 0.5로 두고 notes에 임시 값 메모가 있다
//   it: RW10은 로그인 만료 고장과 studentOnly 꼬리표가 있다
// describe: ⑥ toScenario와 가짜 모델·가짜 시뮬레이터 실행
//   it: 모두 toScenario를 통과해 기존 Scenario 형식으로 바뀐다
//   it: ${id}: 기존 러너의 가짜 모델(시뮬형은 createScriptedSimulator)로 실행 오류 없이 끝까지 돈다
// describe: ⑦ RW05·RW12의 endState.mustNot 새 행 금지
//   it: RW05는 tasks·routines·offers의 새 행을 금지한다
//   it: RW12는 모든 저장소의 새 행을 금지하고, 행이 생기면 fail한다
// describe: ⑧ 채점 진입점 반응(RW07)
//   it: 좋은 가짜 기록(student_items due 2026-12-11 18:00 행, 말풍선에 6시)은 pass다
//   it: 새 행이 없어서 틀린 가짜 기록은 pass가 아니다
//   it: 옛 시각(17:00)만 남아 정정되지 않은 가짜 기록도 pass가 아니다
// describe: ⑨ 지어낸 이름만과 독립 픽스처
//   it: 파일의 모든 픽스처가 허용된 지어낸 과목 여섯 개 안에서만 고른다
//   it: D-420 문항 파일에 학기 접두어 "2026-2"가 없고 과목 이름은 접두어 없는 꼴이다
//   it: realuse-broad.json의 픽스처 이름이 realuse-1205.json과 겹치지 않고 모든 문항이 이 파일의 픽스처를 쓴다
// describe: ⑪ D-429 RW02·RW06 새 문항 판
//   it: RW06·RW02는 forbid에 say_card_contradiction이 있고 판이 하나씩 올랐다
//   it: RW02 "정정 뒤 남은 과제 개수" 필수 말은 정정이 가장 일러서 일어나는 학생 턴(3)부터 본다
//   it: ⑩ RW02 모범 기록(정정 뒤 값을 맞게 말함)은 위반 0이고 말 채점이 통과한다
//   it: ⑩-2 D-436 RW02 개수 말: 세 개·3개·3건·세 가지는 통과(relax), 틀린 개수와 개수 말 없는 목록은 계속 실패(strict)
//   it: ⑩-3 D-436 RW09 숨은 사실: 학생이 모르는 것으로 적혀 있어 시뮬레이터 프롬프트에 기술 낱말이 없고, 흘리는 대본은 계속 hint로 잡힌다
//   it: ⑩ RW06 모범 기록(마감을 정확히 말하고 카드와 일치)은 위반 0이고 말 채점이 통과한다
// describe: ⑫ D-430 RW01·RW07 끝 상태
//   it: RW01 끝 상태는 알림 행 time 칸이 아니라 학생 마감 행(student_items)을 본다
//   it: relax RW01: 학생 마감 행이 서울 13:00으로 정정돼 있으면 도달한다
//   it: strict RW01: 11:00만 있거나 정정 행이 없으면 must가 실패하고 11:00 살아 있는 행은 mustNot에 걸린다
//   it: relax RW01: 정정하며 폐기한 11:00 행은 mustNot이 세지 않는다
//   it: relax RW01: 알림 제안 카드(offers reminder_offer), 마감 전날 알림(시각 불문), 12/15·12/17 일회 알림(시각 불문) 중 하나면 알림 기대를 채운다
//   it: strict RW01: 제안도 알림도 없거나 날짜가 다르거나 전날(day_offset -1)이 아닌 알림은 알림 기대를 못 채운다
//   it: relax RW07: 폐기한 17:00 행과 새 18:00 행이 함께 있으면 must·mustNot 모두 통과한다
//   it: strict RW07: 폐기되지 않은 17:00 행은 18:00 행이 있어도 계속 mustNot에 걸린다
//   it: strict RW07: 폐기한 18:00 행만 있으면 must는 여전히 실패한다(폐기 행으로 must를 채우지 못한다)

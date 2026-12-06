// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 56개
// describe: ① 형식 오류 거부
//   it: RU05 원본은 통과한다
//   it: ${name}은 거부된다
//   it: RW·RG·RB 접두어 id는 받고 signature는 null도 받는다
// describe: ② RU05 로더와 toScenario
//   it: 저장소 문항을 읽고 기존 Scenario 형식으로 바뀐다(학생 턴은 문항 turns와 같다)
//   it: finals-week 가짜 세계: 과목 7, 마감 지난 1 + 앞으로 3, 공지 4
//   it: 파일 안 id 중복과 파일 사이 id 중복은 거부한다
//   it: realuse-로 시작하지 않는 파일은 읽지 않는다
// describe: ③~⑦ 채점 진입점
//   it: ③ beta-15 모양(날짜 빈 마감 줄, student_items 없음, 서명 코드)은 fail이고 서명이 맞는다
//   it: ④ 모범 기록은 pass이고 서명은 missing이다
//   it: 날짜는 due_at 서울 시간 기준으로 같음 비교한다
//   it: source가 다르면 맞지 않고 ~ 없는 칸은 부분 포함으로 보지 않는다
//   it: whenTurn: 행에 turn이 있으면 그 턴과 같아야 하고 없으면 보지 않는다
//   it: ⑤ stores가 없으면 endState는 unknown이고 pass가 아니다(서명이 없어도 말이 맞아도)
//   it: 빠진 저장소 칸은 unknown이고 offers 등 새 저장소도 이제 채점한다(D-416)
//   it: ⑥ routines에 모든 마감 전날 알림 행(deadline_due·일 차이 -1·마감 하나에 안 묶임)이 생기면 mustNot에 걸려 fail
//   it: ⑥-2 D-436 칸 이름의 점(.)은 행 안 칸이고 빈 글 기대는 칸이 없거나 null인 행이다. 옛 kind 칸은 아무것도 못 막는다(죽은 감시)
//   it: 말은 labre와 card 줄만 본다(학생 줄·backstage는 안 센다)
//   it: mustSay.has는 모두 있어야 한다(한 줄이 아니라 장면 전체에서)
//   it: signature null이면 n/a이고 also 코드만 있으면 missing이다
//   it: D-432: 서명(signature)은 pass 판정에 쓰지 않는다(missing이어도 다른 조건이 맞으면 pass, also만 있어도 pass)
// describe: ⑦ 날짜 정규화와 a|b 대안
//   it: 12/16 = 12월 16일 = 2026-12-16 = 12.16
//   it: 연도가 다르면 다른 날이다
//   it: 날짜가 아닌 낱말은 공백 무시 부분 포함이고 a|b는 하나만 있어도 된다
//   it: 12.5 점수 같은 소수는 날짜 아닌 것으로 본다(월 13 이상)
// describe: ⑧ loadRealuseHoldout
//   it: 환경 변수가 없으면 던진다
//   it: 폴더의 realuse/ 아래 문항을 읽고 옛 scenarios/는 읽지 않는다
//   it: realuse/가 없으면 던지고, 오류 글에 문항 본문을 싣지 않는다
//   it: 로더 소스는 문항 본문을 출력하지 않는다(console 호출 없음)
// describe: ⑨ 러너 연결: --set realuse·realuse-holdout, --plan
//   it: 인자 해석과 오류 문구
//   it: loadScenarioSet이 realuse를 기존 Scenario 묶음으로 돌려준다
//   it: --plan: 문항 수·턴 수·금액과 unwired_faults를 낸다(모델 호출 없음)
//   it: --plan: 리허설 문항(RR·RN 아홉 개)만 고르면 gate 상한 안이고 모든 고장 종류가 연결돼 있다(D-489)
//   it: --plan realuse-holdout: 폴더 없이는 시작 전 거부(2), 있으면 문항 id를 내지 않는다
// describe: D-429 afterTurn
//   it: ⑧ 정정 전 카드의 3개는 afterTurn 2 필수 말을 채우지 못한다(칸이 없으면 통과하던 것)
//   it: ⑧ 같은 모양 두 번째: 정정 전 말풍선의 3개도 afterTurn 뒤 말이 아니면 실패다
//   it: ⑧ 정정 뒤 턴에 3개가 있으면 통과한다(afterTurn 당 턴 포함)
//   it: ⑨ 옛 기록(turn 없음)은 afterTurn을 무시하고 전체 글로 채점하며 notes를 남긴다
//   it: 형식: afterTurn은 양의 정수만 받고 칸이 없는 문항은 그대로 읽힌다
//   it: pairs도 afterTurn 뒤 글로만 본다
// describe: D-433 ⑬ 판정자 꺼짐(기본)에서는 이전과 같고, 켜면 --plan에 최대 호출 수·예상 비용 줄이 나온다
//   it: 인자 해석과 오류 문구
//   it: 꺼짐: 판정자 칸이 없고 금액은 문항 계획 합계 x 1.3 그대로다. 켜짐: 줄이 더해지고 금액에 최대 판정자 비용이 더해진다
//   it: --must-say-judge-reference --plan: 호출 수와 예상 비용만 낸다(라벨 12개, 약 [금액 가림] 이하, 문항 계획 줄 없음)
//   it: D-438: --must-say-judge-reference --plan의 마지막 줄은 run.mjs가 읽는 count·usd가 유한한 수이고 count는 calls와 같고 0보다 크다
//   it: --must-say-judge-reference는 키가 없고 가짜 판정자도 없으면 시작 전 거부(2)
//   it: --must-say-judge-reference: 라벨마다 판정자를 한 번씩 부르고 일치 수·틀린 항목·기준을 낸다
// describe: D-433 ⑥ 진입점: --must-say-judge가 채점 뒤 낱말 불통과 항목만 부르고 낱말 결과와 따로 기록·보고한다
//   it: 켜면 낱말 pass는 그대로 false이고 판정자 칸·호출 수·보고 줄이 더해진다. 끄면 칸이 없다
//   it: D-471 항목 2: --must-say-judge가 켜지면 needsJudge 확인 표시도 판정자에게 넘겨 flagJudge를 저장하고 pass에 반영한다

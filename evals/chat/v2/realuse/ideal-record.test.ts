// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 35개
// describe: ① 문항 24개(1205·broad) 정답 기록이 채점기를 통과한다
//   it: RU01~RU12·RW01~RW12 모두 읽혔다
//   it: ${id}: 끝 상태 must·mustSay·서명·mustNot 모두 통과
//   it: 1205·broad 문항의 must 쪽 도달 불가는 0이다
//   it: D-436 죽은 감시 칸 0개: 모든 문항의 mustNot 칸이 그 저장소 행에 실제로 있다(1205·broad·1202·rb·bait 전부)
//   it: D-436 (strict) 옛 kind 칸은 죽은 감시 칸으로 계속 잡히고, 점(.) 칸은 앞 칸 이름이 실제 칸일 때만 닿는다
//   it: 1205·broad의 죽은 감시 칸(mustNot 도달 불가)은 표와 같다
// describe: ② 1205·broad 밖 문항 파일(1202·rb·bait)
//   it: 문항이 읽혔다(점검이 조용히 비지 않는다)
//   it: 도달 불가는 KNOWN_UNREACHABLE 표와 같다(빠지면 표에서 빼라, 새로 생기면 실패)
//   it: 이 밖 문항의 정답 기록도 모두 통과한다(점검 대상에서 빠진 것은 표에 남는다)
// describe: ③ 점검 대상에서 빠진 문항은 표로 남는다
//   it: 전 문항을 점검했고 빠진 문항 표가 비어 있다(빠진 것이 생기면 id와 이유가 실패 글에 나온다)
//   it: 글이 아닌 값에 부분 포함(~)을 쓴 must는 조용히 건너뛰지 않고 이유와 함께 빠진다
// describe: ④ 정답 기록 만들기
//   it: must마다 행 하나: ~ 칸은 값을 담은 글, 칸 없는 ~는 값 그대로, source·whenTurn을 따른다
//   it: mustSay: has마다 첫 대안, pairs는 대상과 값을 한 문장에, afterTurn은 그 턴 이후에 둔다
//   it: signature가 있으면 required 코드가 기록 codes에 든다
//   it: 끝 상태 must와 mustNot이 서로 부딪히면(정답 기록이 mustNot에 걸리면) 문제로 잡는다
// describe: ⑤ 행 칸 이름 표와 도달 불가(짝 시험: 옛 모양은 잡히고 고친 모양은 통과)
//   it: 표는 여섯 저장소 모두에 있고 문항이 쓰는 칸이 모두 들어 있다(실제 쓰는 문항 칸 중 표에 없는 것은 시험 목록에 이유와 함께 선다)
//   it: 요청 상태 state 표와 topic 낱말 표가 실제 코드 값을 담는다(읽기 근거)
//   it: 옛 RW01 모양(routines time~13:00)은 unreachable_key로 표시되고 정답 기록 점검이 실패한다
//   it: 고친 RW01 모양(student_items due_date 13:00 + offers/routines 대안)은 도달 불가가 없고 정답 기록이 offers 대안으로 통과한다
//   it: 옛 RU12 모양(topic 정확히 exam_dates)은 실제 topic 모양과 맞지 않아 정답 기록이 통과하지 못한다
//   it: 고친 RU12 모양(topic~ notice)은 도달 불가가 없고, 실제 topic 모양(쉼표로 이은 종류)과 정확히 같음도 정렬되어 있으면 닿는다
//   it: 요청 상태 state가 없는 값(finished)이면 도달 불가다
// describe: ⑥ RW07: 폐기한 17:00 행과 새 18:00 행을 함께 둔 기록은 통과한다(A-3 짝)
//   it: relax: 폐기한 17:00 + 새 18:00 → 끝 상태 통과
//   it: strict: 폐기하지 않은 17:00 행이 남으면 mustNot이 실패한다
// describe: D-434 대안(anyOf) 자가 점검
//   it: ⑦ RG04·RG05는 대안 형식으로도 정답 기록이 통과한다(빠짐 0)
//   it: 대안의 첫 검사가 행이면 그 행을, 사건 코드이면 codes·turnCodes를 정답 기록에 넣는다
//   it: 도구 호출 대안이 첫 검사이면 성공한 호출을 정답 기록에 넣는다
//   it: 도달 불가: 대안 안의 행 검사가 모두 없는 칸이고 다른 대안도 없으면 잡고, 기록 검사 대안이 있으면 닿을 수 있으니 안 잡는다

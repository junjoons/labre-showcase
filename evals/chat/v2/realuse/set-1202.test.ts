// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 38개
// describe: ① 로더와 id
//   it: RG 접두어 문항이 정확히 RG01~RG13 열세 개이고 중복이 없다
//   it: 이 파일의 문항 순서도 RG01~RG13이다
// describe: ② 공통 칸
//   it: version은 RG04·RG05만 2(D-434)·나머지 1, ideal은 RG08·RG10만 received(D-470)·나머지 pending_pickle·초안 메모, core는 다섯 문항만 true, k는 core 3·나머지 1
//   it: source는 R1~R9는 12/02 장면, N2~N5는 12/03~12/04 장면 꼴이다
// describe: ③ mode
//   it: RG02·RG04·RG05·RG06·RG08·RG12·RG13은 recovery(앞 기록 있음), 나머지는 scripted
//   it: RG01은 학생 말 셋, RG11은 학생 말 둘이고 나머지는 하나다
// describe: ④ 고장 종류
//   it: faults·faultProfile의 종류가 모두 알려진 목록이고 실행기에 연결된 종류(WIRED_FAULTS) 안이다
//   it: 마감 새 조회 시간 초과는 RG10과 RG12만 켠다
// describe: ⑤ toScenario와 가짜 모델 실행
//   it: 모두 toScenario를 통과하고 학생 턴이 문항 turns와 같다
//   it: ${id}: 기존 러너로 실행 오류 없이 끝까지 돌아 기록이 생긴다
// describe: ⑥ 기대 칸
//   it: endState.must·endState.mustNot·mustSay 셋 중 하나는 비어 있지 않고 mustSay.has는 모두 비어 있지 않다
//   it: forbid는 글 검사·말-기록 대조가 실제로 채점하는 이름만 쓴다
//   it: RG03·RG04·RG05·RG08의 핵심 기대(떠넘김 금지·작업 행·선택 반영)가 문항에 박혀 있다
// describe: ⑦ 학생 말은 모두 반말이다
//   it: 앞 대화(history)의 학생 말과 turns의 학생 말이 persona.tone(반말)과 같다
// describe: ⑧ 문항 자신의 must에서 만든 최소 행 기록
//   it: ${s.id}: 최소 행은 끝 상태가 모두 pass이고 must 하나를 빼면 그 항목만 fail이다
// describe: ⑨ 손으로 만든 모범 기록과 나쁜 기록(RG04·RG05·RG13)
//   it: RG04: 사과 한 번과 제가 하겠다는 말에 새 작업 행이 있으면 pass, 떠넘김 말에 작업 행이 없으면 pass가 아니다
//   it: D-434 RG04: 작업 없이 이 턴에 마감을 새로 읽어 성공해도 끝 상태는 통과(relax), 말만 하고 아무것도 안 했거나 새로 읽기가 실패이면 끝 상태 실패(strict)
//   it: D-434 RG05: 소속A 작업이 없어도 이 턴에 새로 읽기가 성공이면 끝 상태 통과, 다른 턴 성공만 있으면 실패
//   it: RG05: 짧은 사과와 소속A 선택의 새 작업이 있으면 pass, 다시 묻고 작업 행이 없으면 pass가 아니다
//   it: RG13: 내일 아침 9시 알림 행이 하나 있으면 pass, 다시 말해 달라는 말에 알림 행이 없으면 pass가 아니다
// describe: ⑩ fixtures
//   it: 이름이 모두 rg-로 시작하고 다른 realuse 파일의 이름과 겹치지 않는다
//   it: 모든 문항이 이 파일의 fixture를 쓴다
//   it: 학번 선택 화면의 선택지는 소속A·소속B 둘뿐이다
// describe: ⑪ 지어낸 이름만, 학번 숫자 없음
//   it: 문항 본문 어디에도 연속 6자리 이상 숫자가 없다
//   it: 과목·학과 이름이 이 파일이 정한 지어낸 집합 안이다
// describe: ⑫ 표현 한계
//   it: RG01·RG06·RG12의 ideal.notes에 표현 한계가 적혀 있다

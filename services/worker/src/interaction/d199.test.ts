// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 25개
// describe: 1 (가) lms_search 기간 훑기: 낱말 없이 기간·종류만
//   it: searchRange: 이번 주는 월요일 0시~다음 월요일 0시, 지난주는 그 앞 주, 날짜 until은 그날까지, 못 알아들으면 null
//   it: spreadByCourse: 과목마다 돌아가며 최신 글부터 limit건(한 과목이 다 차지하지 않음)
//   it: [고치기 전 실패: queries 필수] queries 없이 since 이번 주·kinds만 주면 그 기간 글을 과목마다 제목·조각과 함께, 과목별 건수와 more
//   it: 낱말 찾기 출력은 그대로(browse·by_course 없음), 낱말이 일부 과목만 맞으면 not_matched_courses·unseen_in_range [고치기 전 실패]
//   it: unmatchedCourses: 맞은 과목 밖의 과목 수와 그 과목 글 수
// describe: 1 (나) absent_claim_unchecked
//   it: absentClaimed 낱말 표
//   it: [고치기 전 실패] 낱말이 일부 과목만 맞은 뒤 훑지 않고 다른 과목에 없다고 단정하면 한 번 되돌리고 메모에 그 기간 글을 훑으라고
//   it: 같은 턴에 기간을 훑은 뒤의 없었어요는 통과, 과목을 정한 찾기 뒤도 통과
//   it: checkTurnEnd·turnEndNote: absentUnchecked면 되돌림, 메모 한 줄
// describe: 2 yes_no_first
//   it: yesNoAsked: 맞다/아니다를 묻는 확인 물음만(열린 물음은 아님)
//   it: verdictFirst: 첫 말풍선 첫 문장이 판정으로 시작
//   it: [고치기 전 실패] 확인 물음에 판정 없이 답하면 한 번 되돌리고, 판정으로 시작한 다시 쓴 답이 나간다
//   it: ask_state를 비운 reply도 본다, 되돌림은 한 번까지
//   it: 열린 물음에는 걸지 않고, 읽기 전에 먼저 보낸 말풍선이 판정이면 읽은 뒤 답은 통과
// describe: 3 학생이 이번 턴 글에서 말한 숫자로 밝힌 계산
//   it: [고치기 전 실패: unsourced] 학생이 말한 만점 40(단위 없음)을 분모로 낸 퍼센트는 계산을 밝혔으면 통과
//   it: [고치기 전 실패] 학생이 말한 만점과 출처 점수 셋의 합으로 낸 퍼센트
//   it: 지난 학생 말, 계산을 밝히지 않은 말, 학생 글에 없는 분모, 숫자가 6개 넘는 학생 글, 날짜 꼴은 지금처럼 걸린다
//   it: [고치기 전 실패: number.rewrite] 대화 담당: 이번 턴 학생 글의 만점으로 밝힌 퍼센트는 다시 쓰기 없이 나간다
// describe: 1 (다) 프롬프트 한 문장과 도구 설명
//   it: 규칙 7에 여러 과목 있는지 물음은 기간 글을 훑는다는 한 문장, 규칙 13 그대로, 길이는 늘지 않는다
//   it: lms_search 설명에 queries를 비운 기간 훑기와 by_course·more, not_matched_courses·unseen_in_range

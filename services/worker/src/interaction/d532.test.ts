// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 26개
// describe: D-532 (a) 링 안 from·to: 기간 날짜·요일이 실리고 기간 말 해석기를 안 부른다
//   it: from=2026-12-07·to=2026-12-13이면 period에 from·to·요일이 있고 findPeriod·resolvePeriod 호출 0
//   it: 링 안 도구 명세에만 선택 칸 from·to가 있다(꺼짐은 없음)
// describe: D-532 (b) 코드가 센 건수
//   it: 마감 없는 과제 2(P1-e 칸) + 기간 안 1 + 12/14 항목 1 + 기간 밖 낸 과제 1이 건수로 맞다
//   it: 부분 실패 표시가 있으면 no_due_partial: true
//   it: 지난 마감 미제출은 overdue_count에만 세고 기간 안·밖에 안 센다
//   it: 새 사실에 제목·과목명 같은 학교 글이 없다(period 안은 날짜·요일·숫자·표시뿐)
// describe: D-532 (c) 모르는 것은 0이 아니라 모른다고 싣는다
//   it: P1-e 칸이 없는 새 조회 결과면 no_due_known: false이고 no_due_count가 없다
//   it: 받아 둔 자료로 읽은 결과도 no_due_known: false
//   it: 낸 과제를 저장소에서 못 읽으면 submitted_outside_known: false이고 목록은 막히지 않는다
// describe: D-532 (d) 날짜가 틀리면 사유·칸·달력 사실을 돌려주고 읽지 않는다
//   it: ${name} → bad_format, field ${field}, 달력 사실, 새 조회 없음
// describe: D-532 (d2) 빈 칸은 안 준 것과 같다
//   it: from·to가 빈 글이면 기간 날짜 길이 아니라 지금 길(range)이다
// describe: D-532 (e) 링 밖은 결과 바이트가 그대로이고 새 칸이 없다
//   it: range만 쓰는 링 밖 호출은 period에 새 칸이 없고, 링 밖에서 from·to가 와도 읽지 않는다
//   it: 링 안이어도 from·to 없이 range만 오면 지금 길(기간 말 풀이)이다
// describe: D-532 (f) 일요일에도 날짜로 준 이번 주는 오늘 하루로 줄지 않는다
//   it: 12/13(일)에 12/07~12/13을 주면 period가 7일이고 그 주 항목이 기간 안이다
//   it: 긴 기간(365일 넘음)도 코드가 자르지 않고 days로 알린다
// describe: D-532 (g) 건수 칸은 점수 꼴 숫자가 아니다
//   it: numberTable이 기간 사실의 건수·날짜를 scoreLike로 보지 않는다
// describe: P1-d 링 스위치 해석
//   it: resolveExp(principles)만 켜도 쓰인다

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 13개
// describe: normalizeAttendance (학습현황 화면과 같은 두 응답)
//   it: 과목A: 영상과 수업 출석부를 합쳐 N개, 결석 a·지각 b·미결 c
//   it: 요약에 없는 항목은 unknown, 깨진 응답은 던진다
// describe: 과목 고르기
//   it: 이번 학기는 가장 최근 학기 접두다
//   it: 묻지 않으면 이번 학기 과목만, 지난 학기는 물을 때만
// describe: collectAttendance (결정적, LLM 없음)
//   it: 과목 목록 → LTI 런치 → 고른 과목의 두 GET만 부르고 쓰기는 없다
//   it: LTI를 이미 했으면 다시 하지 않는다(lms.sync와 같은 세션)
//   it: 과목 API가 401이면 던진다(호출자가 로그인 풀림으로 본다)
// describe: 실측 구조와 파서가 맞다(tests/fixtures/hy-attendance/shape.json, 비식별)
//   it: 파서가 읽는 칸이 실측 응답에 같은 타입으로 있다
//   it: 실측 개수: 출결 반영 N(영상 x + 수업 출석부 y), 요약 결석 a·지각 b, modules는 영상 x만

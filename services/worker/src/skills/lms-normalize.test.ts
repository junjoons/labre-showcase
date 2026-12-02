// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 27개
// describe: parseGuarded
//   it: Canvas while(1); 머리를 떼고 JSON을 파싱한다
//   it: 머리가 없는 일반 JSON과 본문 안의 while(1); 문자열은 그대로 파싱한다
//   it: 깨진 JSON이나 빈 문자열은 SyntaxError를 던진다
// describe: attendanceState
//   it: 알려진 LearningX 출결 값을 정규화하고 대소문자·앞뒤 공백을 무시한다
//   it: null·undefined·빈 값·모르는 값·프로토타입 키는 unknown을 돌려준다
// describe: parseCourses
//   it: 정상 과목 목록을 파싱하고 과목명을 정화한다
//   it: 빈 목록은 빈 배열을 돌려준다
//   it: 필수 칸이 빠졌거나 형식이 틀리면 던진다
// describe: normalizeModules
//   it: 항목 종류·출결 여부·영상 길이·마감일·잠금(unlock_at) 분기를 정규화한다
//   it: 빈 모듈 배열은 빈 배열을 돌려주고 필수 칸이 빠진 항목은 거부한다
// describe: parseAssignments
//   it: 정상 과제 목록을 파싱하고 시간대가 붙은 날짜 문자열과 null 마감일을 그대로 보존한다
//   it: 배열 안의 틀린 항목은 건너뛰고 최상위가 배열이 아니면 던진다
// describe: parseDiscussions
//   it: 정상 토론 목록을 파싱하고 시간대 문자열과 마감일 null을 보존한다
//   it: 틀린 항목은 건너뛰고 최상위가 배열이 아니면 던진다
// describe: assignmentSubmitted & assignmentSubmittedAt
//   it: 제출 시각·제출 상태·검토 대기·면제이면 제출 완료로 본다
//   it: 제출 정보가 없거나 미제출이거나 시각 없이 채점만 된 경우 제출로 보지 않는다
//   it: assignmentSubmittedAt은 유효한 시각을 UTC ISO로 바꾸고 없으면 null을 돌려준다
// describe: normalizeTitle & validDate
//   it: normalizeTitle은 앞뒤 공백을 떼고 연속 공백을 하나로 합쳐 소문자로 바꾼다
//   it: validDate는 유효한 날짜 문자열을 그대로 보존하고 무효하거나 빈 값은 null을 돌려준다

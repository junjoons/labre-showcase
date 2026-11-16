// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 13개
// describe: mergeItems
//   it: 두 경로가 같은 공지를 내면 하나로 합치고 found_by를 모은다
//   it: 겹치는 조각끼리 같은 항목도 하나로, 블록이 멀거나 글이 다르면 따로 둔다
//   it: 두 경로의 날짜 표현이 다르면 둘 다 남긴다
// describe: finalizeItems
//   it: 두 경로가 모두 찾고 검산을 통과하면 확인 필요가 아니다
//   it: 한 경로에서만 나온 항목은 single_path로 확인 필요
//   it: 표시한 창의 블록에 걸치면 found_by에 marker를 더한다
//   it: 받아쓰기 불확실·낮은 확신·날짜 불일치는 확인 필요이고 후보 날짜를 모두 준다
//   it: 같은 과목 LMS 항목과 날짜가 다르면 lms_conflict(기존 마감과 id)
//   it: 시작 시각 순서로 50개까지
// describe: findLmsConflict
//   it: 서울 날짜가 같으면 충돌이 아니고, 과목이 없거나 제목이 다르면 보지 않는다

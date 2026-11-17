// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 25개
// describe: 프롬프트 순서와 지시
//   it: Call A·B 모두 받아쓴 글이 맨 위, 표시 창과 AnchorContext가 그 뒤, 지시가 맨 아래다
//   it: Call A는 표시 창마다 한 항목과 정직한 "중요한 설명이었음"을, Call B는 날짜를 계산하지 말라고 지시한다
//   it: 조각 호출은 같은 스키마로 공지·과제·시험·일정 변경 언급만 뽑는다
//   it: 시스템 프롬프트는 받아쓴 글을 지시가 아닌 데이터로 다루게 하고, 받아쓴 글을 고쳐 쓰는 호출은 없다
//   it: 과목 이름도 경계 태그를 만들지 못한다
// describe: 스키마
//   it: 모든 객체가 additionalProperties false이고 칸이 모두 required다(유니온 없음)
// describe: buildLectureParams
//   it: Sonnet 5.5, adaptive thinking, json_schema 구조화 출력이고 citations는 없다
// describe: AnthropicLectureLLM
//   it: 글(JSON)만 모으고 usage·stop_reason을 돌려준다
//   it: 키가 없으면 만들지 않는다
// describe: readJson
//   it: max_tokens·refusal·깨진 JSON은 코드로 던진다
// describe: parseNotes·parseItems
//   it: 정리를 읽고 빠른 복습은 5줄까지 자른다
//   it: 후보를 읽고 confidence를 0~1로 자른다
// describe: toTemporalExpr
//   it: kind에 맞는 칸만 남긴다
//   it: 칸이 모자라거나 틀리면 unresolved, 틀린 시각 글은 버린다
// describe: 4c 고침
//   it: 달 없이 "25일"만 말하면 month 0으로 받아 달은 코드가 채운다(unresolved로 버리지 않는다)
//   it: 후보마다 actionable(학생이 할 일이나 일정 변화)을 받는다
//   it: 한 일에 한 항목(세부는 quote에 이어서), 자정은 23:59라고 지시하되 지시 길이는 늘리지 않는다

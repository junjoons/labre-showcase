// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 19개
// describe: 순수 규칙
//   it: takeValueOwner: 칸을 떼고 값을 돌려준다. 빈 글·모르는 값·객체가 아닌 입력은 없는 것
//   it: timeValuesOf: 시각 칸 값을 HH:MM 후보로 푼다(오전·오후가 모호하면 둘, 못 읽으면 빈 목록)
//   it: saidTimes: 학생 말에서 읽힌 시각만 모은다(시각·때 말·모호한 시각, 날짜만은 없음)
//   it: confirmVerdict: 말한 시각이면 저장, 안 맞으면 제안(owner 줄 구분), 시각 칸이 없으면 저장
// describe: exp.confirmPath: schedule_routine
//   it: 학생이 시각을 말했고 value_owner student면 바로 저장하고 제안·확인 줄이 없다
//   it: value_owner가 없어도 학생이 말한 시각이면 바로 저장한다(확인 남발 금지)
//   it: 학생이 시각을 안 말했는데 모델이 골라 저장하려 하면(me) 저장 0행, 제안 1건(추천값 포함)이고 수락하면 1행이 저장된다
//   it: value_owner를 안 밝혀도 안 맞으면 같은 길이다
//   it: 안 맞는데 student라고 밝히면 저장하지 않고 제안 길로 돌리고 exp.confirm_path.owner_mismatch를 남긴다
//   it: 앞 학생 말(오전·오후 되묻기에 답한 경우)에서 읽힌 시각이면 저장한다
//   it: 꺼져 있으면 value_owner 칸은 도구 스키마에 없고 보내면 invalid_input이며, 안 맞는 시각도 지금처럼 그대로 저장된다
//   it: 켜지면 두 도구에만 value_owner 칸(선택)이 스키마에 생기고 다른 도구는 그대로다. 꺼지면 바이트가 같다
//   it: 외부 글을 읽은 턴·학생 말이 없는 사건 턴의 문은 그대로다: 외부 글 근거 저장은 지금처럼 제안으로만 간다
// describe: exp.confirmPath: update_routine
//   it: 학생이 말한 시각으로 바꾸면 바로 바뀐다
//   it: 모델이 고른 시각이면 바꾸지 않고 변경 제안 1건이 된다
//   it: student라고 밝혔지만 안 맞으면 제안으로 돌리고 owner_mismatch를 남긴다

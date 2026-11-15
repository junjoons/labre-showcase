// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 19개
// describe: (가)(나)(다) 자리 검사 한 길: 첫 검사와 채우기가 같은 재료(seen)로 같은 판정
//   it: (가) 학생 턴: lms_read 글에 나온 11/11(수)가 든 {{course}} 말풍선이 채워져 나간다 [고치기 전 실패: bubble.dropped.unknown_slot]
//   it: (나) 이미 나온 점수(18/20)가 든 자리 말풍선이 나간다 [고치기 전 실패: bubble.dropped.unknown_slot]
//   it: (다) seen에 없는 날짜가 든 자리 말풍선은 지금처럼 버려지고 사유는 date_time이다. 채우기에서 버릴 때도 실제 위반 종류 [고치기 전 실패: fillSlots가 null만 돌려줌]
// describe: (라) 깨움 자료 한 모양: 운영 followFound 길과 평가 noticeFollow 길
//   it: 두 길 모두 맞은 글마다 course_ref·ref를 가진 같은 모양의 자료를 넘기고 {{course}}가 채워진다 [고치기 전 실패: followFound 자료에 course_ref 없음·unknown_slot]
// describe: (마) 올라온 날 판정: 이번 턴 lms_read(read now)가 그 과목·종류를 덮었으면 통과
//   it: lms_read가 그 과목 공지·과제를 덮은 턴: '오늘 새로 올라온 건 없어요'가 나간다 [고치기 전 실패: bubble.dropped.day_judgement]
//   it: 덮지 않았으면(읽기 없음·다른 과목) 지금처럼 막힌다. deadlines_list 없는 오늘·내일 마감 판정도 지금처럼 막힌다
//   it: 검사 함수: 마감 판정은 그대로, 올라온 날 말은 덮은 과목·종류가 있을 때만 비킨다
// describe: (바) reply 없이 끝난 글(살린 글)의 다시 쓰기 한 번
//   it: 경계에 걸린 살린 글은 그 턴에 다시 쓰기를 아직 안 썼으면 한 번 다시 쓰게 한다 [고치기 전 실패: chat.salvage_boundary_retry 없음]
//   it: 이미 다시 쓰기를 쓴 턴이면 지금처럼 버린다
// describe: (사) 접근 막힘으로 실패한 부탁의 not_found는 되돌리지 않는다
//   it: ${label}: turn_end.pass.not_found + turn_end.access_blocked, 넘김·nudge_followup 깨움 없음 [고치기 전 실패: turn_end.nudge.not_found·ask.handoff_after_nudge]
//   it: 일시 실패(timeout)는 지금처럼 되돌린다
//   it: 장부: 막힘 표시는 선택 칸이라 옛 파일을 그대로 읽고, 순수 검사도 같은 판정
// describe: (아) 날이 바뀐 대화 기록의 앞 표시
//   it: 바로 앞 메시지와 서울 날짜가 다르면 [11/11 14:10], 같은 날이면 [14:00]. 다시 만들어도 글자가 같고 앞 턴의 확장이다 [고치기 전 실패: [14:10]만]

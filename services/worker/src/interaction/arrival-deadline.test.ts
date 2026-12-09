// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 27개
// describe: (가) 학생 부탁에 묶인 도착 차례의 마감 쓰기(링 안)
//   it: 저장되고 출처는 공지에서 찾음, 학생 말 행은 0, 카드에 외부 꼬리
//   it: (나) 같은 차례에서 세 번 저장하고 네 번째는 거절(부탁당 상한이 차례당 상한과 같다)
// describe: (다) 묶인 부탁을 학생이 시작했다고 확인되지 않으면 거절(링 안)
//   it: 부탁 origin이 system이면 permit.refuse.origin.system
//   it: origin 칸이 없는 옛 장부 파일이면 permit.refuse.origin.unknown
//   it: 장부 읽기가 실패하면(동의 확인이 던짐) permit.refuse.origin.unknown
//   it: 부탁이 안 묶인 사건(lms_new)은 permit.refuse.origin.none
// describe: (라) 부탁당·하루당 도착 차례 쓰기 상한([I8])
//   it: 같은 부탁에서 ${ARRIVAL_WRITE_ASK_MAX}건 뒤 다음 깨움 차례의 쓰기는 arrival_write_cap
//   it: 오늘 합 ${ARRIVAL_WRITE_DAY_MAX}건 뒤 다른 부탁의 도착 쓰기도 막히고, 하루가 지나면 다시 열린다
//   it: 거절·검사 실패는 세지 않는다
//   it: 장부의 상한 칸이 깨져 있으면 상한으로 읽는다(모르면 막는다)
// describe: (마) 깨움 차례도 도착 차례와 같다
//   it: 학생 부탁의 깨움 차례(ask_wake)에서 저장되고 출처는 공지에서 찾음
// describe: (바) 학생이 버린 같은 마감은 도착 차례가 되살리지 않는다
//   it: 폐기한 같은 마감 행은 그대로이고 저장했다고 올리지 않는다
// describe: (타) 링 끔에서는 이 카드 전과 같은 event_turn 거절
//   it: 도착 차례: 거절 결과·사유 코드가 같고 permit 코드·장부 상한 칸이 없다
//   it: 깨움 차례: 거절 결과·사유 코드가 같다
//   it: 링 끔 도착 차례의 모델 요청 본문은 링 안 차례와 달리 permit 판정 흔적이 없다(도구 결과가 옛 거절 그대로)
// describe: (파) 재시도 차례는 여전히 도구를 무시한다(링 안)
//   it: 예외 뒤 자동 재시도는 reply만 받고 deadline_add를 무시한다
// describe: (하) 도착 차례 저장 뒤 같은 차례의 모델 말풍선에는 오염 표시가 달린다
//   it: tainted_turn이 true
// describe: (거) 학생 차례의 마감 쓰기는 그대로(R2 합격선)
//   it: 학생이 직접 말한 마감은 학생 말 사유로 저장되고 not_bound·args_from_untrusted_text 거절 0

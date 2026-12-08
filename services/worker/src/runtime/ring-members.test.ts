// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 11개
// describe: ring-members (D-592)
//   it: RING_USERS_ENV 상수를 내보낸다
//   it: 빈 환경이면 mode owner이고 아무도 링 안이 아니다
//   it: 주인만 있고 LABRE_RING_USERS가 없거나 공백이면 mode owner(주인만 true)
//   it: 목록 둘이면 mode list이고 주인과 둘만 true다
//   it: 값이 all(대소문자·앞뒤 공백 허용) 하나면 mode all이고 비지 않은 모든 userId에 true다
//   it: 대문자 uuid와 공백 섞인 목록도 대소문자 무시로 맞춘다
//   it: 잘못된 항목(abc·uuid 아님·빈 항목)은 무시되고 사유 코드만 남으며 옆 항목은 산다
//   it: 올바른 항목이 하나도 없으면 mode owner로 돌아가고 주인만 true다
//   it: all이 목록에 섞여(all,uuid) 있으면 all 항목은 잘못된 항목으로 처리한다
//   it: 주인 id가 비면 목록이나 all이 있어도 아무도 링 안이 아니다

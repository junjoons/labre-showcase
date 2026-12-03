// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 7개
// describe: similar_active 사실 칸(D-325)
//   it: (a) 같은 제목 알림이 이미 켜져 있을 때 schedule_routine 결과에 similar_active 1건이 실린다
//   it: (b) 같은 제목이 꺼진(paused)·취소·30분 넘은 것이면 similar_active 칸이 없다
//   it: (c) accept_offer 저장 결과에도 같은 규칙으로 similar_active를 싣는다
//   it: (d) update_routine 결과도 같은 규칙(자기 자신 제외)
//   it: (e) 제목이 다르면 similar_active 칸이 없다
//   it: (f) 결과 JSON에 내부 id·seq·학생 글 인용이 없고 최대 3건까지만 싣는다

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 5개
// describe: 조용한 기억 불러오기(D-72)
//   it: 꺼짐(기본): system 기억 블록은 명시 기억만이고 대화 중간 system 메시지가 없다
//   it: 리뷰 기억이 없으면 켜짐도 꺼짐과 요청이 같다
//   it: 켜짐: 살아 있는 리뷰 기억만 이번 학생 메시지 뒤 system 메시지로 붙고 system 블록은 그대로다
//   it: 어댑터는 대화 중간 system 메시지를 messages의 role system으로 보낸다(Messages API)

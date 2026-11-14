// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 10개
// describe: lms-read-parse
//   it: 공지: while(1); 머리를 떼고 제목·본문(HTML→글)·올린 때·주소 유무를 꺼낸다
//   it: 본문은 NFKC·숨김 글자 제거·주소 꼴 무력화를 지나고 2천 자·3천 자로 자른다
//   it: 과제: 이름·설명·점수 칸(points_possible·submission score·grade)
//   it: 제출물 코멘트: 코멘트 글·점수·작성자가 학생 본인인지(user_id와 author_id)
//   it: 성적: 과목 단위 current_score·final_score, 숫자가 없으면 문서 없음
//   it: 강의계획서: syllabus_body가 비면 문서 없음
//   it: 메시지: 제목·마지막 글·과목 id(context_code, audience_contexts)·과목 문맥 이름
//   it: 모양이 어긋난 항목은 버리고, JSON이 아니거나 목록이 아니면 던진다. 닫힌 종류는 던진다
//   it: htmlToText: 스크립트 제거, 숫자 엔티티, 이상한 숫자는 빈칸

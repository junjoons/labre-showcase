// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 19개
// describe: lms-read-parse
//   it: 공지: while(1); 머리를 떼고 제목·본문(HTML→글)·올린 때·주소 유무를 꺼낸다
//   it: 본문은 NFKC·숨김 글자 제거·주소 꼴 무력화를 지나고 2천 자·3천 자로 자른다
//   it: 과제: 이름·설명·점수 칸(points_possible·submission score·grade)
//   it: 과제: 제출 시각(submission.submitted_at)을 담고, 안 냈거나 형식이 틀리면 null이다(D-166)
//   it: 제출물 코멘트: 코멘트 글·점수·작성자가 학생 본인인지(user_id와 author_id)
//   it: 성적: 과목 단위 current_score·final_score, 숫자가 없으면 문서 없음
//   it: D-176 (바) 성적 current_score·final_score는 퍼센트 단위가 문서에 실린다(있는 칸만) [고치기 전 실패: units 없음]
//   it: 강의계획서: syllabus_body가 비면 문서 없음
//   it: 메시지: 제목·마지막 글·과목 id(context_code, audience_contexts)·과목 문맥 이름
//   it: 모양이 어긋난 항목은 버리고, JSON이 아니거나 목록이 아니면 던진다. 닫힌 종류는 던진다
//   it: htmlToText: 스크립트 제거, 숫자 엔티티, 이상한 숫자는 빈칸
// describe: lms-read-parse 게시판(D-160)
//   it: 묶음: 게시판 id와 글 수(total_post_count), 모양이 어긋난 항목은 버리고 배열이 아니면 던진다
//   it: 글 목록: items의 제목·본문(HTML→글)·올린 때·첨부 유무·글쓴이가 본인인지·공지 표시, 본문(content)은 목록에서 온다
//   it: 본문이 목록에 없는 글은 bodiless로 따로 알린다(글 한 건으로 다시 읽을 것)
//   it: 남의 비밀글·아직 안 올라온 예약 글·제목이나 id가 없는 글은 버린다. 내 비밀글은 담는다
//   it: 본문은 정화를 지난다(숨김 글자 제거·주소 꼴 무력화, 주소가 있으면 hasLink)
//   it: 글 목록 모양이 아니면 던진다. 한 건은 객체, parseRead(board)는 글 목록 문서

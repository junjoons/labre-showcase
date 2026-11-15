// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 28개
// describe: 1(나) 결과 사건 턴 침묵 재현 → 고침 (PR04·PR29·PR32 모양)
//   it: ${id}: 시작 줄만 한 물음은 답 못 받은 물음이고, 사건 턴의 deadlines_list는 not_asked가 아니며 모델이 말한다
//   it: 사건 턴에서 모델이 읽기 뒤 wait하면 사실 메모를 붙여 다시 부르고, 그래도 말이 없으면 템플릿 한 줄(mustSpeak)
//   it: 사건 턴의 읽기 목록은 화면에 올리지 않는다(show_list는 false로)
// describe: 7(나) 사건 턴의 읽기는 화면에 코드 줄·맡김을 만들지 않는다
//   it: 출결 과목이 안 맞아도 과목 목록 줄을 올리지 않고, 자료가 없어도 일을 맡기지 않으며 차례가 이어진다
//   it: 마감 자료가 하나도 없으면 사건 턴은 맡기지 않고 없다는 사실만 준다
// describe: 7(가) PR33: 뒤 학생 턴에서 이미 답했으면 같은 답일 때 wait가 통과한다
//   it: answered_after_asked가 사건 글에 있고 답 못 받은 물음이 없어 wait로 끝난다(템플릿 없음)
// describe: 7(나) 사건 턴 도구 목록
//   it: 맡긴 물음이 없는 사건 턴(보고·지연)은 읽기 도구를 목록에서 빼고, 부작용 도구 거절은 그대로다
// describe: 5 lms_read 도구 (학생 턴)
//   it: 그 자리 읽기가 없으면 도구 목록에 없다
//   it: 판단 재료: hits(낱말 둘레 조각·점수·올린 날·과목 번호), searched, not_read, not_readable. 화면에는 아무것도 안 올린다
//   it: 낱말이 없으면 최신순(성적·코멘트 포함), kinds를 비우면 notice·assignment·submission_comment, 한 줄 query는 낱말로 나눈다
//   it: 게시판(D-160): Canvas 공지와 게시판 글이 한 결과로 오고 항목마다 출처·본인 글 여부·게시판 공지 표시, searched에 게시판 범위
//   it: board를 직접 고르면 그대로, notice가 없으면 board를 더하지 않는다
//   it: 도구 설명: 공지는 Canvas 공지와 과목 게시판 두 곳에 있을 수 있다는 한 줄, board 종류, <trust>는 그대로
//   it: 낱말 거름은 띄어쓰기를 무시한 판도 본다(NFKC)
//   it: open_ref는 직전 결과 한 건의 본문을 새 요청 없이 준다. 모르는 번호면 found false
//   it: 물은 과목이 없으면 course_matched false와 쓸 수 있는 과목 번호·이름
//   it: 체험 학생은 체험 모드라 읽을 수 없다는 사실, 관문 막힘은 lms_problem·why·other_ways(deadlines_list와 같다)
//   it: 읽은 LMS 글을 옮긴 부작용 도구 인자는 출처 관문이 거절한다(seenUntrusted)
// describe: 6 8초 넘으면 뒤에서 이어 받아 lms_read_done 사건으로 답한다
//   it: 기다림을 넘으면 reading: in_background, 끝나면 사건 글(fenceData lms_read)로 모델이 답한다. 맡긴 물음은 그 턴 학생 메시지
//   it: 뒤에서 읽다 실패하면 같은 사건으로 못 했을 때의 말, 모델이 말하지 않으면 실패 한 줄
//   it: 읽기 성공 뒤 두 번 다 말이 없으면 정리 못 했다는 한 줄
//   it: 사건 턴의 lms_read는 뒤로 돌리지 않고 기다린다(사건이 사건을 낳지 않게)

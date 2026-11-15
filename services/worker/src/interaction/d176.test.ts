// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 31개
// describe: (가) 목록 경주는 화면에 올리기로 한 목록에만 건다
//   it: show_list false 목록만 있으면 결과 뒤 호출이 상한(6초, 시험은 5ms)을 넘겨도(가짜 지연) 모델 답이 나가고 목록 카드는 안 나간다 [고치기 전 실패: chat.fallback.list_late + 목록 대체]
//   it: show_list를 비운(화면에 올릴) 목록은 지금처럼 늦으면 기다리지 않고 대체 목록이 나간다
//   it: show_list true는 지금처럼 도구 직후 목록이 올라가고 경주가 없다
//   it: show_list false여도 결과 뒤 호출이 실패하면 지금처럼 대체 목록이 나간다
// describe: (나) 글자로 쓴 제목과 항목 자리의 짝
//   it: 자리 밖 글에 Y 제목이 있고 항목 자리가 X만 가리키면 title_pair 위반 [고치기 전 실패: 위반 없음]
//   it: Y 자리도 있거나, 자리가 Y만 가리키거나, 그 제목이 둘 이상 항목에 맞거나, 4자 미만이면 위반이 아니다
//   it: 학생 턴: 위반이면 경계 다시 쓰기 결과에 kinds title_pair와 refs_you_can_use가 오고, 다시 쓴 말이 나간다
// describe: (다) follow_up이 ok인 턴의 {{when}}은 경계 검사도 채운 글로 본다
//   it: 같은 응답의 follow_up(once)이 ok면 다시 쓰기 없이 채워져 나가고 모델 호출이 하나 적다 [고치기 전 실패: chat.boundary_retry]
//   it: follow_up이 없는 턴의 {{when}}은 지금처럼 위반이라 다시 쓰게 한다
//   it: 앞 응답에서 follow_up을 건 뒤 reply + lms_read 응답의 {{when}} 말풍선은 먼저 보내기로 나간다
// describe: (라) lms_read 과목 글이 수강 과목에 안 맞으면 항목 제목으로 한 과목을 찾는다
//   it: coursesByItemTitle: 띄어쓰기를 뺀 글이 든 제목의 과목들(겹치지 않게), 2자 미만은 없음
//   it: 한 과목에 맞으면 그 과목으로 읽고 결과는 course_matched true, matched_by item_title [고치기 전 실패: course_not_matched·courses_you_can_use]
//   it: 여러 과목 항목에 맞거나 어디에도 안 맞으면 지금처럼 courses_you_can_use
//   it: 수강 과목에 맞는 글은 항목 제목을 보지 않는다
// describe: (마) 숫자: 계산값의 출처 대조
//   it: 퍼센트를 '점'으로 쓴 값(41/50 → 82점)은 a/b×100 계산 통과 [고치기 전 실패: unsourced]
//   it: 계산을 밝힌 말풍선에서 출처 숫자 넷의 평균은 계산 통과 [고치기 전 실패: unsourced]
//   it: 두 단계 계산(60·75 평균에서 92를 뺀 차)도 계산 통과 [고치기 전 실패: unsourced]
//   it: 계산 말이 없으면, 또는 같은 말풍선에 지어낸 점수가 섞이면 지금처럼 출처 없음
//   it: 출처 점수 꼴이 40개를 넘어도 같은 말풍선의 출처 숫자 셋의 평균은 본다 [고치기 전 실패: unsourced]
//   it: (바) 출처 표: 성적 value_units percent 칸은 출처 모양이 N%다
// describe: (마)(바) 학생 턴 lms_read 성적 단위와 결과 사건 턴의 찾은 사실
//   it: lms_read 결과의 성적 칸에 value_units percent가 실린다 [고치기 전 실패: value_units 없음]
//   it: 결과 사건 턴의 점수 출처에 그 부탁의 찾은 사실(앞 lms_read 성적)이 들어 number.rewrite가 없다 [고치기 전 실패: number.rewrite]
// describe: (사) 첫 응답의 reply 없는 머리말 글은 도구 실행 전에 먼저 보낸다
//   it: 첫 응답이 글 + lms_read면 머리말 꼴 글이 읽기 전에 나간다 [고치기 전 실패: chat.text_between_tools, 읽기 때 말 없음]
//   it: 판정이 든 글(머리말 꼴 아님)과 두 번째 응답의 도구 사이 글은 지금처럼 보내지 않는다

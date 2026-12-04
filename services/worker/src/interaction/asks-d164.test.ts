// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 41개
// describe: asking_student
//   it: 부탁이 없거나 시도가 없으면 되돌림(찾지도 않고 묻기), 남은 칸은 모든 종류 + 맡김
//   it: 마감 읽기 하나라도 불렀으면 통과(학생만 아는 것을 묻는 것)
//   it: 맡김만 했거나 뒤에서 읽기만 묶였어도 통과
//   it: consentOffered true + asking_student + 시도·맡김·읽기 모두 0 → pass true, consent true (D-336)
//   it: inputAsked true + asking_student + 시도 0 → pass true, input true, 로그용 consent 아님 (D-395)
//   it: inputAsked true여도 promised·laterAsked 검사는 그대로 돈다 (D-395)
//   it: needsOrder true + asking_student + 시도 0 → pass true, order true (D-398)
//   it: needsOrder true여도 promised·laterAsked·답 모양 검사는 그대로 돈다 (D-398)
//   it: needsOrder true여도 not_found + 시도 0은 지금처럼 되돌림 (D-398)
//   it: 같은 입력에서 consentOffered 없음·false → asking_student 되돌림 유지 (D-336)
//   it: consentOffered true여도 not_found + 시도 0은 지금처럼 되돌림 (D-336)
//   it: consentOffered true + asking_student여도 promised·laterAsked·답 모양 검사는 그대로 돈다 (D-336)
// describe: not_found
//   it: 낱말로 찾은 공지 0건 하나만 → 되돌림, 남은 칸에 공지·게시판 없음
//   it: 낱말 없이 방금 읽은 공지·게시판 0건 → 덮음, 통과(없음이 답)
//   it: 방금 읽은 종류 셋 이상 → 덮음. 조금 전 것(cached)은 덮지 않는다
//   it: 마감을 새로 읽었으면 덮음(covers.read now). 받아 둔 자료는 덮지 않는다
//   it: 실패·거절한 읽기는 덮지도 칸도 아니다
//   it: 서로 다른 칸이 둘이면 통과(덮지 않았어도), 같은 종류 묶음 두 번은 한 칸
//   it: 맡긴 일과 lms_read 하나면 두 칸
//   it: 남은 칸이 없으면 통과(막힘)
// describe: answered
//   it: 근거 없이 사실 꼴 → unsupported 되돌림. 사실 꼴이 없으면 통과
//   it: 읽은 결과(0건 포함)나 최근 찾은 사실이 있으면 통과
//   it: 실패한 읽기만 있으면 근거가 아니다
//   it: codeActed true + answered + factShaped + 시도·사실 0 → 통과, false면 unsupported 유지 (D-398)
//   it: codeActed true + answered여도 promised·laterAsked·답 모양 검사는 그대로 돈다 (D-398)
// describe: working
//   it: 도는 일이 있어야 통과, 없으면 working_without_task
// describe: 남은 칸
//   it: 맡길 수 없거나 이미 맡겼으면 task가 없다
// describe: 사실 메모
//   it: 사실만: ref, 본 곳 건수·방금, 안 본 곳 이름, 맡김, 진행 중인 일. 명령형 없음
//   it: 부탁에 본 곳이 없으면 "아직 없음", unsupported는 근거 없음 사실 한 줄
// describe: 되돌림 수·넘김·턴 끝 상태
//   it: nudgeAsk는 되돌림 수를 올리고, 상한은 2
//   it: 합친 부탁의 되돌림 수는 더한다(합치기로 상한을 비켜 가지 않음)
//   it: handOffAsk는 next=followup과 남은 칸을 남기고 파일 왕복에서 살아남는다(모르는 칸 글은 버림)
//   it: 시도의 낱말 표시는 true만 남는다
//   it: settleAsk: asking_student는 학생 답 기다림(열림), 덮지 못한 not_found는 막힘, 덮은 not_found는 답함, 넘긴 부탁은 찾는 중

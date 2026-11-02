// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 10개
// describe: parse
//   it: while(1); 를 떼고 파싱한다
//   it: use_attendance=false 영상은 출결 대상 아님으로 남기고 과제는 출결과 무관하다
//   it: 필수 필드가 없는 응답은 거부한다
// describe: syncLms
//   it: LTI 런치 뒤에 modules를 호출하고 끝나지 않은 항목을 user_items로 넣는다
//   it: 런치를 건너뛰면 modules가 400이다
//   it: 다시 돌려도 같은 항목을 중복해서 넣지 않고 기한만 바뀌면 [변경]으로 남긴다
//   it: 과목이 없으면 런치하지 않는다
//   it: [학교 시스템 연동 세부 가림]은 결과, 저장된 행, 오류 문구에 나오지 않는다 (THREAT G-16)

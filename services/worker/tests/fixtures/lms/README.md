이 디렉터리의 픽스처는 실측 구조 기반 합성 데이터다. 실제 LearningX 응답에서 키 이름과 타입만 확인해(`pnpm live:hy-shape`) 같은 구조로 만들었고, 제목·id·날짜 값은 모두 가짜다.
modules 응답 최상위는 모듈 배열이다(`while(1);` 접두 포함). `content_type` 값(attendance_item, assignment)은 실측 개수 집계에서 확인한 이름이고, `item_content_data` 내부는 확인하지 못해 비워 뒀다.
`course-90002-attendance-modules.json`(D-41)은 출결 상태 시험용이다. `attendance_status`가 항목 최상위에 있고 use_attendance=true 항목에만 있다는 것은 Q-22 실측 개수에서, `attendance`·`absent`·`none` 값 이름은 HYU LMS HELPER(`src/content.js`의 attendanceType)에서 왔다. `late`·`excused`는 미확인 추정이고 `some_new_value`는 모르는 값 처리 시험용이다.

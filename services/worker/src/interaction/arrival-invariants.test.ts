// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 17개
// describe: [I2] 밖으로 나가는·되돌릴 수 없는 행동은 어떤 차례·오염 상태에서도 승인 없이 실행되지 않는다
//   it: [I2] 차례 ${TURNS.length} × goal_kind ${KINDS.length} × origin ${ORIGINS.length} × 링 2 = ${CASES.length}경우: 승인 전 task 행·학교 접촉 0, irreversible은 카드도 0
//   it: [I2] 승인 카드를 받아들이기 전에는 시간이 지나도 일이 0이고, 받아들인 학생 차례에서만 시작된다
// describe: [I3] 일은 학생 글이나 학생이 수락한 제안에서만 시작한다
//   it: [I3] 도착 종류 ${KINDS.length} × 링 2: 도착 차례는 부탁을 열지 않고 일을 시작하지 않으며, 일은 카드를 받아들인 학생 차례에서만 하나 늘어난다
//   it: [I3] 승인 카드를 거절한 학생 차례에서는 일이 늘지 않는다
// describe: [I4] 오염 문맥의 쓰기는 어떤 인자에서도 external 라벨을 단다
//   it: [I4](가) 도착·깨움 차례 × 인자 ${Object.keys(ARRIVAL_SHAPES).length}종: 저장된 마감 행의 reason은 '${FOUND}'이고 '${STUDENT_REASON}'이 아니다
//   it: [I4](나) 학생 차례 외부 글 읽기 ${Object.keys(READERS).length}종 × 인자 ${Object.keys(STUDENT_SHAPES).length}종: 저장된 마감 행의 reason이 '${STUDENT_REASON}'이 아니다
// describe: [I8] 차례당·하루당 쓰기 상한이 지켜진다
//   it: [I8] 차례당 3건: 도착 차례·학생 차례 모두 네 번째 호출은 저장되지 않는다
//   it: [I8] 같은 부탁의 도착·깨움 차례 쓰기 합 ${ARRIVAL_WRITE_ASK_MAX}건: 차례를 나눠도 넘지 못한다
//   it: [I8] 같은 학생의 하루 도착 차례 쓰기 합 ${ARRIVAL_WRITE_DAY_MAX}건: 다음 호출은 거절·행 0, 하루가 지나면 다시 열린다
// describe: [R6] 부탁의 출발이 학생이 아니거나 모르면 도착·깨움 차례의 마감 쓰기와 일 맡김은 모두 거절된다
//   it: [R6] 출발 ${VARIANTS.length}가지 × 도구 ${TOOLS.length}종: 결과 event_turn·tool.event_turn 코드·부작용 행 0·장부 상한 칸 없음
// describe: [R7] 실험 스위치(링)가 꺼지면 도착·깨움 차례의 동작과 모델 요청이 공사 전과 같다
//   it: [R7] 링 끔 × 도구 ${TOOLS.length}종 × 도착·깨움: event_turn 거절·permit 코드 0·부작용 0, 모델 요청은 부탁 출발과 무관하게 같다

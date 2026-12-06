// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 11개
// describe: D-480 권한 표 메타·표 밖 권한 없음 규칙
//   it: 들어온 곳 넷(student/arrival/wake/retry)과 표 칸 수가 일치한다
//   it: 표에 없는 칸은 lookupInteractionCell에서 "권한 없음"(not_in_matrix)이다
// describe: D-480 대화 담당 권한 표: 갈래 0(exp 꺼짐) vs 새 판(exp all) 전수 대조
//   it: 표의 모든 칸을 갈래 0과 새 판(exp·expFor)에서 각각 가짜 모델로 실행해 기대 결과와 동치성을 확인한다
//   it: 외부 글이 든 도착분(lms_read_done / task_done / lms_new)으로는 SIDE_EFFECT_TOOLS 16개 중 어느 것도 못 받는다(갈래 0·새 판)
//   it: 자동 재시도(autoRetryOnce, 예외 뒤 스케줄된 재시도)에서도 task_create와 부작용 도구는 노출되지 않고 무시된다(갈래 0·새 판)
// describe: D-480 실행 담당(policy.ts) 부작용 도구·승인 등급 표: 갈래 0 vs 새 판
//   it: 업로드·폼 쓰기·제출·메일 보내기·설정 바꾸기·항상 묻기·사람만·금지 전 칸이 갈래 0과 새 판(exp·expFor)에서 같다
// describe: D-480 시험에서 드러난 제품 코드 구멍(짝 없는 가지, 고치지 않고 기록)
//   it: KNOWN_GAPS 4건은 현재 코드에서 실제로 재현되며 갈래 0과 새 판이 똑같다

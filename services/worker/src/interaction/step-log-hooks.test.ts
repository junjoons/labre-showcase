// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 9개
// describe: 발걸음 기록 싱크 createStepLogHooks(D-535)
//   it: onStep만 구현하고 주인이 아니면 저장소를 부르지 않고 바로 돌아온다
//   it: 주인이면 행 하나씩 저장소에 쓰고 at을 채운다
//   it: 쓰기가 false·동기 던짐·비동기 거절·영원히 안 끝남이어도 onStep이 즉시 돌아오고 로그는 step_log.write_failed 하나다
//   it: 같은 turn_id의 행은 앞 쓰기가 느려도·실패해도 step_no 순서로 이어 붙어 나간다
//   it: 속성 시험: 어떤 비코드 문자열을 info 칸에 넣어도 저장소에 닿은 행 JSON에 그대로 나타나지 않는다
//   it: buildToolStepInfo → onStep: scope_label은 과목 표 id 조회만, count_kind는 닫힌 어휘만, 외부 글 원문은 0바이트
//   it: composeHooks에서 발걸음 싱크가 던져도 다음 훅이 돈다
//   it: TOOL_STEP_LABEL이 INTERACTION_TOOLS·FACT_TOOL_NAMES 전부를 덮고 reply·wait는 발걸음이 아니다

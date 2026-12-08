// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 22개
// describe: worker env loader
//   it: parses KEY=VALUE lines, comments, quotes and export prefixes
//   it: returns only the names the worker needs
//   it: passes the bubble-check revert switch (D-83) through when set
//   it: passes the title-screen switch (D-102) through when set
//   it: passes the item-summary switch (D-518) through when set
//   it: passes the owner turn-trace switch (D-358) through when set
//   it: D-529 주인 링 안 effort 스위치(LABRE_CHAT_EFFORT_RING)를 넘기고, 없으면 싣지 않는다
//   it: passes the owner-only exp switch (D-504) through when set
//   it: passes the new-item alerts switch (D-158) through when set
//   it: passes the LMS store switch and the egress cap (D-182) through when set
//   it: 받아쓰기 이름(D-215)을 고르고 키는 선택 목록에만 있다
//   it: D-224 워커 비용 카운터 경로(LABRE_WORKER_COST_PATH)를 넘긴다
//   it: D-218 누적 원 장부 경로(LABRE_STT_LEDGER_PATH)를 넘긴다
//   it: 수업 녹음 정리 스위치와 정리 상한(D-217)을 넘긴다
//   it: passes the multi-student sync switch and the Kernel cap (D-113) through when set
//   it: passes the test-scope switches (D-115) through when set
//   it: passes the per-student caps (D-111) through when set
//   it: passes the chat thinking·effort switches (D-104) through when set
//   it: never exports ANTHROPIC_API_KEY even when the file has it
//   it: refuses to start when a required name is missing or empty, naming only the names
//   it: treats an unreadable file (undefined) as everything missing

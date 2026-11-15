// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 14개
// describe: worker env loader
//   it: parses KEY=VALUE lines, comments, quotes and export prefixes
//   it: returns only the names the worker needs
//   it: passes the bubble-check revert switch (D-83) through when set
//   it: passes the title-screen switch (D-102) through when set
//   it: passes the new-item alerts switch (D-158) through when set
//   it: passes the LMS store switch and the egress cap (D-182) through when set
//   it: passes the multi-student sync switch and the Kernel cap (D-113) through when set
//   it: passes the test-scope switches (D-115) through when set
//   it: passes the per-student caps (D-111) through when set
//   it: passes the chat thinking·effort switches (D-104) through when set
//   it: never exports ANTHROPIC_API_KEY even when the file has it
//   it: refuses to start when a required name is missing or empty, naming only the names
//   it: treats an unreadable file (undefined) as everything missing

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 5개
// describe: kill switch supervisor
//   it: starts the worker when the kill file is absent
//   it: idles without starting while the kill file exists, logging a code only
//   it: stops a running worker when the file appears and restarts when it goes
//   it: stop() ends polling

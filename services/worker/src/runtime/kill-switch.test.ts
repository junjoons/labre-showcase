// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 13개
// describe: kill switch supervisor
//   it: starts the worker when the kill file is absent
//   it: idles without starting while the kill file exists, logging a code only
//   it: stops a running worker when the file appears and restarts when it goes
//   it: stop() ends polling
// describe: DB 킬 스위치(D-225)
//   it: 둘 중 하나라도 켜져 있으면 멈춘다
//   it: DB를 못 읽으면 마지막 값을 유지하고 사유 코드는 한 번만 남긴다
//   it: 꺼진 채 못 읽으면 꺼진 채 유지한다(못 읽었다고 켜지지 않음)
//   it: DB 읽기가 없으면 파일만 본다
//   it: 감독기는 15초 주기마다 DB를 읽고 그 값으로 멈추고 다시 켠다
//   it: 감독기를 멈춘 뒤 끝나는 읽기는 워커를 다시 켜지 않는다
//   it: 읽기가 느려도 겹쳐 부르지 않는다

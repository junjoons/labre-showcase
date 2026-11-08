// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 5개
// describe: 기억 저장 Supabase 어댑터(D-57)
//   it: create는 memory_worker_create RPC를 부르고 seq·대체 목록을 돌려준다
//   it: forget은 memory_worker_forget RPC, active는 학생 범위 active 행에서 기한 지난 것을 뺀다
// describe: 기억 저장 메모리 구현(D-57)
//   it: seq, 같은 slot·scope 대체, 잊으면 slot 억제를 RPC와 같게 한다

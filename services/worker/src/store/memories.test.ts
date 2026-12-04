// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 14개
// describe: 기억 저장 Supabase 어댑터(D-57)
//   it: create는 memory_worker_create RPC를 부르고 seq·대체 목록을 돌려준다
//   it: forget은 memory_worker_forget RPC, active는 학생 범위 active 행에서 기한 지난 것을 뺀다
// describe: 기억 저장 메모리 구현(D-57)
//   it: seq, 같은 slot·scope 대체, 잊으면 slot 억제를 RPC와 같게 한다
// describe: 기억 출처 origin(042, D-362)
//   it: 인메모리 create는 student_said, 리뷰 기억은 model_inferred로 채운다
// describe: 사실 칸 쓰기 보조 createFact(D-364)
//   it: kind fact·scope global·created_by fact_tool·origin을 쓰고 같은 학생의 같은 칸만 대체한다
//   it: memory_events에 supersede·create를 본문 없이(slot·origin·seq만) 남긴다
// describe: 메모리 판 createFact 거절은 운영(044)과 같다(D-402)
//   it: 억제된 slot은 MemorySuppressedError이고 행·이벤트가 늘지 않는다(다른 학생의 억제는 상관없다)
//   it: 살아 있는 더 높은 출처가 있으면 MemoryLowerOriginError이고 아무것도 바뀌지 않는다. 같은 순위 이상은 덮는다
//   it: 다른 학생·다른 slot·지운·대체·만료 행은 순위 기준이 아니고 되살아나지도 않는다

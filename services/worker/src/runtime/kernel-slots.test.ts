// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 14개
// describe: kernel slots (D-113)
//   it: reads LABRE_KERNEL_MAX_CONCURRENT within 1..10, default 3
//   it: never runs more than the cap: five students at once through a fake Kernel
//   it: gives a freed slot to a chat lookup before an earlier scheduled sync
//   it: a chat-scoped session takes the slot before a waiting sync session
//   it: times out after the wait and leaves the queue (no slot leaked)
//   it: a chat session that cannot get a slot in 60s fails its open (existing failure path)
//   it: releases the slot when the session request fails
//   it: releases the slot even when deleting the session throws
//   it: frees a slot whose session was never deleted after its Kernel timeout
//   it: a lease runs its sessions one after another on one slot and frees it at the end
//   it: a lease that cannot get a slot rejects without running the job
//   it: a lease frees its slot when the job throws
//   it: rejects a cap outside 1..10

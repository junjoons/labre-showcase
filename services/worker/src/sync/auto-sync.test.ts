// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 41개
// describe: latestSlot
//   it: picks the latest slot at or before now, falling back to yesterday
// describe: auto sync tick
//   it: does nothing between slots once the slot was handled
//   it: catches up several missed slots with a single run
//   it: on lost login posts one card, records the time and does not retry
//   it: an error neither posts a card nor throws, and is not retried in the same slot
//   it: puts one D-1 card at 18:00 for items due tomorrow
//   it: sends no D-1 before 18:00 or the day after
// describe: D-1 push
//   it: sends the template through the same PushPort once, with the card ref as data
//   it: goes through notify-policy: sent at night by the current setting, held when proactive is blocked
// describe: network failure at 18:00 (D-230)
//   it: a throwing dueOn fails that tick and the next minute sends once
//   it: gives up after 21:00 with a reason code and never sends late
//   it: a chat card already out is not repeated when the push is what failed
//   it: no items tomorrow counts as sent and is not asked again
//   it: a failing push does not break the tick
// describe: 하루 전 알림 종류별 말풍선 (D-223)
//   it: 출결 대상 아닌 자료가 섞여도 과제·영상만 칩 줄로 나눠 보이고, 푸시 제목에 종류별 개수가 있다
//   it: 한 건 과제 푸시는 실제 시각까지 제출이고 시청 · 출결 반영이 아니다
//   it: 마감 없는 과제·토론 행(due_at null, D-516)은 던지지 않고 D-1에서 건너뛴다
//   it: 출결 대상 아닌 자료만 있으면 말풍선도 푸시도 없다
// describe: scheduled relogin (D-30)
//   it: needs_human 무인 결과는 잠그지도 알리지도 않고, 무인 로그인이 쉬는 동안은 항목도 읽지 않고 로그인하지 않는다 (D-269)
//   it: alive session: syncs without logging in
//   it: expired session: logs in once with the auto item, then syncs
//   it: 학교 차단 대비 브레이크·학생 정지 중에는 재로그인하지 않는다(D-112)
//   it: 멈춤이 없으면(hold null) 재로그인은 그대로다
//   it: locked item: skips without logging in and notifies once per lock across slots
//   it: no auto item: skips silently (no card, no push, no login)
//   it: bad password: locked, no retry in the slot or the next, one notification
//   it: stuck screen after leaving the login page (D-645): not locked, no lock notification, the slot does not retry
//   it: an old left_login_no_lms reason no longer notifies a lock; only bad_password does (D-645)
//   it: caps login attempts at one per slot, across items and after a failed sync
//   it: runs the whole slot inside the per-student exclusive section (rule 8)
//   it: a throwing login or vault read neither throws nor retries in the slot
//   it: lock notification goes through notify-policy (proactive) and survives a failing push
// describe: 동기화 뒤 이벤트 루틴 훅(D-59)
//   it: ok로 끝난 회차에만 afterSync를 부르고, 훅이 던져도 회차는 끝난다
//   it: 재로그인 뒤 다시 돈 동기화가 ok면 그때 부른다

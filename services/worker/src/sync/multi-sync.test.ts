// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 30개
// describe: multi-student scheduled sync times (D-113)
//   it: gives each student a fixed minute inside 07:30~08:30 and 17:30~18:30, spread by user id
//   it: runs three students once each at different minutes, all inside the windows, never at night
//   it: does nothing at night even for a student who just saved the vault item
//   it: skips a missed window instead of catching up later
//   it: re-reads the target list on every tick (a revoked consent stops the next window)
//   it: runs nothing for a held (paused or braked) student and records the reason
//   it: one student failing to log in does not stop the others
//   it: a student whose load throws does not stop the others
//   it: sends D-1 once after the student’s evening sync, and by 19:00 at the latest
//   it: sends D-1 right after the evening run finishes
//   it: D-1 that fails on the network is retried next tick, and given up after 21:00 (D-230)
//   it: D-1 gives up at 21:00 with a reason code after a failure
//   it: a slot timeout retries inside the window on the next tick
// describe: first sync after the vault item is saved (D-113)
//   it: syncs once within a tick when a consented student saves the item, even outside the windows
//   it: only once a day even if the item is saved again
//   it: defers a night save to 07:30 and counts it as the morning sync
//   it: a save after 07:00 syncs right away
// describe: global Kernel cap with the scheduled sync (D-113)
//   it: five students due at once never open more than three sessions, and all of them run
// describe: sync targets from the database (D-113)
//   it: keeps only consented students with an auto Hanyang item who are not demo accounts
//   it: works while profiles has no demo column (no row says demo)
//   it: fails closed when any read fails (no targets this tick)
//   it: a target read failure skips the tick without throwing
// describe: per-student state files (D-113)
//   it: keeps one file per student and returns {} for a new student
//   it: refuses a student key that is not a uuid (no path outside the folder)
//   it: drops non-string fields from a hand-edited file

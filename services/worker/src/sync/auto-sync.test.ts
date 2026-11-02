// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 9개
// describe: latestSlot
//   it: picks the latest slot at or before now, falling back to yesterday
// describe: auto sync tick
//   it: does nothing between slots once the slot was handled
//   it: catches up several missed slots with a single run
//   it: on lost login posts one card, records the time and does not retry
//   it: an error neither posts a card nor throws, and is not retried in the same slot
//   it: puts one D-1 card at 18:00 for items due tomorrow
//   it: sends no D-1 before 18:00 or the day after

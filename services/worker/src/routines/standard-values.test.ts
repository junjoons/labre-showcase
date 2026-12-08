// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 13개
// describe: checkTime
//   it: HH:mm(00:00~23:59)만 받는다
// describe: checkDate
//   it: YYYY-MM-DD가 달력에 있는 날이면 통과, 요일 꼬리는 맞을 때만
//   it: 형식·달력·요일 불일치를 사유로 가른다
// describe: resolveStandard
//   it: 한 번 알림: 모델이 낸 값이 그대로 run_at이 된다
//   it: 날짜 없음(date_mode none)이면 오늘, 지난 시각이면 time_passed(날짜가 아니라 시각까지)
//   it: 형식 오류는 reason·field로 거절한다(2026-02-30, 12/10, 25:00, 15시)
//   it: 요일 꼬리: 맞으면 통과, 어긋나면 weekday_mismatch
//   it: 매주·매일·매달은 모양만 본다(오전·오후 되묻기 없음: 03:00은 새벽 3시 그대로)
//   it: 끝: count는 정수 글자, until은 달력의 오늘 이후 날짜
//   it: 마감 기준(event): 시각은 HH:mm, 분 단위는 그대로

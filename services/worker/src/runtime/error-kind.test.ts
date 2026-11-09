// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 7개
// describe: 오류 분류(D-63)
//   it: undici fetch 실패(원인 사슬의 ENOTFOUND·ECONNRESET)는 network
//   it: AbortSignal.timeout·Playwright TimeoutError는 timeout
//   it: 상태 코드가 있는 실패는 http_4xx·http_5xx, 본문은 싣지 않는다
//   it: 비용 상한은 budget, Supabase는 db_<코드> 또는 network
//   it: PostgREST error 칸: 응답 없는 fetch 실패(code 빈 값)는 network, 코드는 그대로, 이상한 코드는 other
//   it: 결과는 늘 짧은 분류 낱말이다(메시지가 새지 않는다)

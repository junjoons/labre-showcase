// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 28개
// describe: upsert(메모리 어댑터)
//   it: 첫 회차는 넣고, 같은 내용을 다시 읽으면 내용 쓰기 0·synced_at만
//   it: 본문이 바뀐 행만 update하고 first_seen_at·notified_at은 그대로, 점수 지문이 생기거나 바뀌면 notified_at을 비운다
//   it: 다 읽은 칸에서 사라진 행은 gone_at만(지우지 않음). 다 읽지 않은 칸·다른 과목은 그대로, 다시 나타나면 gone_at을 지운다
//   it: quiet 행(기준 칸)은 넣으면서 알린 것으로 적는다
// describe: 모양 검사(checkRow)
//   it: 저장 동의 전(bodyStored false) 행은 제목·본문·값을 비운다
//   it: 길이는 027 상한으로 자르고, id·종류·지문이 어긋나면 코드만 담아 던진다
//   it: 알림 상태: 모르는 종류·모양이 어긋난 기준은 버린다
// describe: Supabase 어댑터
//   it: 그 학생의 그 종류 행을 읽고, 새 행은 중복 무시 upsert, 같은 행은 synced_at만 고친다
//   it: 쓰기 실패 오류에는 단계와 코드만 있고 본문·제목·학생 id가 없다
//   it: 기다리는 행은 notified_at·gone_at이 없는 알림 종류만, 본문 칸 없이 읽는다
//   it: 알림 상태는 user_id로 upsert하고 숫자·종류·해시만 싣는다
// describe: 찾기용 훑기·한 건(D-184)
//   it: 학생으로 먼저 거르고 종류·과목·올린 때로 좁혀 최신순, 저장 동의 전 행은 글 없이, 사라진 행도 표시와 함께
//   it: since가 ISO 모양이 아니면 거르지 않는다(질의에 모델 글을 싣지 않음)
//   it: Supabase 훑기: user_id·kind·course_name 거르기, since는 올린 때 없는 행 포함, 최신순, 오류는 코드만
//   it: Supabase 한 건: 저장 동의 전 행은 글을 비워 돌려준다
// describe: D-199 기간 훑기의 끝(until)
//   it: 메모리: until 전에 올린 글만(그때는 빠짐), 올린 때 없는 행은 남고, ISO 모양이 아니면 거르지 않는다
//   it: Supabase: since·until이 함께면 and(gte,lt)와 올린 때 없는 행, until만이면 lt와 올린 때 없는 행
// describe: D-235 찾는 낱말로 넓게 거르기
//   it: 3000행: 낱말로 거른 뒤 최종 판정한 결과가 낱말 없이 읽은 결과와 같고, 받는 본문 수는 크게 준다
//   it: 제목 없는 코멘트는 과제 행 제목이 맞으면 본문이 온다(결과 조각·열기 재료)
//   it: 무늬: 글자·숫자만 차례로, 대소문자 있는 비ASCII는 _, 글자·숫자 없는 낱말이 섞이면 거르지 않는다
//   it: Supabase: 가벼운 열로 범위 전체, 본문은 ilike로 맞을 수 있는 행만, 제목으로 맞는 행은 키로
//   it: Supabase: 거를 수 없는 낱말이면 지금처럼 본문까지 한 번에 읽는다

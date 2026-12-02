// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 9개
// describe: createSupabaseTaskFiles
//   it: list는 task_files 표에서 task_id로 조회한 행을 그대로 돌려준다
//   it: list는 data가 null이면 빈 배열을 돌려준다
//   it: list는 표 조회 오류 시 경로·세부 메시지 없이 고정 오류를 던진다
//   it: read는 task-files 버킷에서 내려받은 바이트를 Uint8Array로 돌려준다
//   it: read는 download 오류 시 세부 내용 없이 고정 오류를 던진다
//   it: read는 오류가 없어도 파일(data)이 null이면 고정 오류를 던진다
//   it: put은 task_files 표에 upsert하고 오류 시 고정 오류를 던진다
//   it: write는 task-files 버킷에 upsert false로 올리고 오류 시 고정 오류를 던진다

// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 10개
// describe: 요청 조립
//   it: 모델, 상한, 도구 모음, 컨텍스트 정리를 그대로 싣는다
//   it: 도구 결과에 짝 호출의 toolset_name을 돌려주고 스크린샷을 이미지로 싣는다
//   it: 성공이 아닌 결과는 is_error, 커스텀 도구는 toolset_name 없이 보낸다
// describe: 응답 변환
//   it: 텍스트, tool_use, 원본 블록, usage를 돌려주고 null 캐시 필드는 뺀다
// describe: 어댑터
//   it: 주입한 클라이언트로 한 번 호출하고 네트워크를 쓰지 않는다
//   it: 키가 비면 만들지 않는다
//   it: LABRE_ANTHROPIC_API_KEY만 읽고 없으면 undefined(가짜로 돌아간다)

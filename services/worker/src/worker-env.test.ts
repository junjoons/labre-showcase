// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 15개
// describe: 워커 환경 검사(LABRE_ENV)
//   it: dev(기본) + labre-dev 주소는 돈다
//   it: dev + 운영 주소는 env_mismatch
//   it: prod + 운영 주소는 돈다
//   it: prod + labre-dev 주소는 env_mismatch
//   it: prod인데 infra/prod.json이 자리표시자거나 주입기 주소가 틀리면 env_config_missing
//   it: 모르는 환경 이름, 주소 없는 prod, 깨진 주소는 env_mismatch
//   it: dev에 Supabase 주소가 없으면 메모리 저장소로 돈다(네트워크 없음)
//   it: 어긋나면 종료 코드 78
//   it: 지금 맥의 .env.local 모양(LABRE_ENV 없음)은 dev다
// describe: 환경별 주입기 설정
//   it: dev는 infra/dev.json을 읽는다
//   it: prod.json의 자리표시자 주소는 받지 않는다
//   it: 상시 워커 환경 로더가 LABRE_ENV를 넘긴다
//   it: 상시 워커 환경 로더 허용 목록에 LABRE_STEP_LOG가 포함된다(D-535)

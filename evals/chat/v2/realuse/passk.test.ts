// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 33개
// describe: 적응형 pass^k: 한 문항
//   it: ① k=3에서 pass,pass,pass면 passHatK 참, 시도 3
//   it: ② pass 다음 fail이면 거기서 멈춘다(시도 2, 통과 1, 거짓)
//   it: ③ 첫 시도 fail이면 시도 1에서 멈춘다
//   it: ④ k=1은 한 번 돌고 끝이다
//   it: ⑤ error·excluded 시도는 통과로 세지 않고 거기서 멈춘다
//   it: 시도가 k보다 많이 들어와도 k번까지만 센다(방어)
//   it: k는 문항 칸을 쓰고 실행 인자로 덮어쓸 수 있다
// describe: 제외율과 보고
//   it: --exclude 값 읽기: 문항id@시도번호 목록
//   it: ⑥ 제외율 = 제외 시도 / 전체 시도, 보고 첫 줄이 제외율과 목록이다
//   it: 제외가 없으면 첫 줄은 제외 없음
//   it: 문항이 없으면 0으로 나누지 않는다
// describe: 주 상한 자동 축소
//   it: ⑦ 상한 80% 미만이면 계획 그대로, 경고 없음
//   it: ⑦ 80% 이상 100% 미만이면 줄이지 않고 경고 줄만 낸다
//   it: ⑦ 100% 이상이면 핵심만 k=1, 비핵심은 건너뛰고 비용이 줄어든다
//   it: k가 이미 1인 핵심은 그대로 둔다
// describe: 이번 주 쓴 금액 읽기(서울 월요일 0시)
//   it: 주 시작 계산: 서울 월요일 00:00
//   it: ⑧ 이번 주 요약만 합치고 지난주 것은 뺀다
//   it: ⑧ 월요일 0시(서울) 경계 양쪽: 직전은 지난주, 정각부터 이번 주
//   it: 요약에 savedAt 칸이 있으면 파일 수정 시각보다 그것을 쓴다
//   it: 비용 칸이 없는 옛 파일·깨진 파일·폴더 없음은 0으로 세고 경고를 남긴다
// describe: D-432 서명 재현 판단(judgeSignature)과 요약
//   it: ① 서명이 없으면 n/a다
//   it: ② 시도 1번에 required가 있으면 reproduced(hits 1, attempts 1)
//   it: ③ 시도 1번에 required가 없으면 unconfirmed다(not_reproduced 아님, 재측정 RU09 모양)
//   it: ④ 시도 3번 중 한 번만 required가 나와도 reproduced다("한 번이라도")
//   it: ⑤ 시도 3번 모두 required가 없으면 not_reproduced다
//   it: ⑥ 시도 2번 모두 required가 없으면 unconfirmed다
//   it: ⑦ also 코드만 있는 시도는 required 없음으로 본다(also 확대 금지)
//   it: ⑧ 전체 줄 "서명 재현 a/b (확인 불가 c)"는 unconfirmed를 분모에서 빼고 따로 센다(7문항: 일치 2, 확인 불가 4, 불일치 1)

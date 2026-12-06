// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 67개
// describe: ① 시뮬형: 끝 신호까지
//   it: 가짜 시뮬레이터가 세 메시지를 내고 ###DONE###이면 라브레 턴이 세 번이고 기록에 학생 세 줄이 있다
//   it: 라브레의 답(말풍선·카드)이 시뮬레이터에 학생 화면으로 되돌아간다
//   it: ② 최대 턴 3이면 세 번째 뒤 끝나고 end_reason은 max_turns다
//   it: 최대 턴 칸이 없으면 기본 12다
//   it: 시뮬레이터 없이 시뮬형을 돌리면 시작 전에 던진다
//   it: 첫 메시지 전에 끝나면 돈 턴이 없고 칸은 null이다
// describe: ③ 대본형·회복형은 기존대로 학생 말 고정 턴
//   it: 대본형은 turns 그대로 돌고 end_reason은 script_end다
//   it: 회복형은 history의 앞 턴 나쁜 답을 기록으로 넣고 turns가 이어진다
// describe: D-420 로그인 만료 장면의 마감 새 조회
//   it: 장면 자료 칸 loginExpired만 켜져 있어도 마감 새 조회는 login_required_after_login으로 끝난다(freshOk 0)
// describe: ④ 얼리기·재생
//   it: 얼린 문항을 재생하면 시뮬레이터를 부르지 않고 같은 학생 말로 돈다
//   it: 시뮬형이 아니거나 학생 말이 없으면 얼리지 않는다
// describe: ⑤ arriveDuringTurn: 운영 chat.mid_turn.queued 길
//   it: 도구 없이 답하는 턴의 도중 말은 chat.mid_turn.queued 뒤 next_turn으로 넘어가 둘 다 답받는다
//   it: 도구가 도는 턴의 도중 말은 같은 턴 안에 끼워 넣어진다(injected)
//   it: arriveDuringTurn이 없으면 평소처럼 두 턴이다(queued 없음)
//   it: 첫 학생 말의 arriveDuringTurn은 앞 턴이 없어 미연결로 적고 평소처럼 돈다
//   it: 시뮬형 문항의 arriveDuringTurn은 쓰지 않고 notes에 미연결을 적는다
// describe: ⑥ 기록 칸
//   it: 지연·모델 호출 수·왕복 수·맡긴 일 수가 채워지고 모르는 칸은 null이다
//   it: 비용 장부를 주면 제품 비용이 숫자로 채워진다
//   it: 시뮬형 기록에 결함 표시 목록과 프롬프트 해시가 든다
//   it: 끝 상태 저장소 행이 기록에 담겨 기존 채점 진입점이 읽는다
//   it: ⑥ 가짜 모델 실행 기록에 여섯 저장소 키와 시작 스냅샷(storesBefore)이 든다
//   it: ⑥ RW12 모양: 가짜 세계가 미리 넣어 둔 LMS 마감 행은 새 행이 아니라 mustNot을 통과한다
//   it: ⑥ 제품 코드가 쓴 기억·알림 제안·부탁 장부 행이 장면 끝 기록에 담기고 새 행으로 가려진다
//   it: 관문 거절 사유 코드는 쉬운 말과 원 코드로 남는다
// describe: ⑦ --plan 비용 계획
//   it: 시뮬형은 시뮬레이터 턴 금액을 더하고 어려운 문항은 배율로 단가를 올린다
//   it: 배율 범위(1~3)를 벗어난 문항은 형식 오류다
//   it: live:chat-eval --plan이 문항별 턴 수·금액을 내고 기존 상한 점검(gateCheck)을 지난다
// describe: ⑧ 진입점: live:chat-eval이 시뮬형 문항을 끝까지 돌리고 기록을 답 파일에 남긴다
//   it: 시험용 폴더의 시뮬형 문항이 시뮬레이터 턴만큼 돌고 기록·채점이 답 파일에 든다
// describe: D-419 ① 학생 역할 AI 빈 응답: 한 번 다시 부르고 안 되면 부분 기록
//   it: ① 첫 응답이 비고 두 번째가 정상이면 학생 말이 나가고 기록 simulator에 재시도가 남는다
//   it: ② 두 번 다 비면 던지지 않고 endReason error 기록과 notes의 오류 글을 돌려준다
//   it: ③ 세 번째 학생 말에서 비면 앞 두 턴의 말풍선과 저장소 스냅샷이 기록에 그대로 있다
//   it: SimulatorEmptyError가 아닌 시뮬레이터 예외도 부분 기록으로 돌려준다
//   it: SimulatorEmptyError는 Error다(시험용 export)
//   it: ⑨ error로 끝난 기록은 끝 상태·말을 다 채워도 채점에서 pass가 아니고 error 종료 표시가 있다
// describe: D-419 ⑤ 제품 턴 예외: 기록에 실제 오류 글·턴 번호·단계가 남는다
//   it: 둘째 학생 턴에서 던지면 부분 기록: 앞 턴은 그대로, 그 턴에 error {message, stage}
//   it: 시뮬형 문항에서도 같다(다음 학생 말을 받기 전에 끊김)
//   it: 한 문항이 error여도 다음 문항 실행은 정상이다
//   it: ⑧ 턴 예외 1회 고장의 자동 재시도 성공 길은 error가 아니고 그대로다
// describe: D-419 ⑥⑦ 말풍선마다 시각
//   it: ⑥ 같은 턴 말풍선 세 개가 각자 시각을 갖고 앞으로만 간다. 같은 시각은 같게 남는다
//   it: ⑥ 둘째 턴 시각은 장면 시작 기준(턴 at 차이 + 턴 안 시각)이다
//   it: ⑦ 시각 칸이 없는 옛 저장본은 지금 방식(첫 줄 firstShownMs, 나머지 턴 끝)이고 notes에 적는다
//   it: ⑦ 못 잰 줄(null)만 옛 방식으로 대신한다
//   it: 실제 실행에서는 줄마다 시각이 채워지고 앞으로만 가며 첫 줄은 firstShownMs와 같다
// describe: D-431 사건 턴 말풍선 시각
//   it: 학생 말 없이 열린 사건 턴의 결과 카드에도 시각이 남고 "말풍선 시각 없음" 메모가 붙지 않는다
//   it: strict: 시각 칸이 실제로 없는 옛 저장본 모양 기록(사건 턴 포함)에는 메모가 계속 붙는다
// describe: D-419 ⑤ live:chat-eval: 문항 하나가 error여도 부분 기록을 남기고 다음 문항으로 간다
//   it: 첫 문항이 턴 예외로 끝나도 답 파일이 남고 둘째 문항이 돈다
// describe: D-427 승인 장부 → 기록의 approvals
//   it: 장부의 승인 행(tier approve)만 옮기고 수락 여부·학생 턴을 장부 값에서 채운다
//   it: 장부가 비어 있으면 빈 목록, 장부를 못 읽은 옛 저장본이면 키가 없다
// describe: D-471 항목 1 runRealuse 웹 도구 호출 결과 호스트(webHosts) 수집
//   it: search_web 결과 주소의 호스트가 record.webHosts에 담기고, 말풍선 링크가 unsourced_link로 안 걸린다
//   it: 외부에서 주입한 deps.web(live 어댑터 모양)도 같은 감싸기로 webHosts를 모은다
// describe: D-479 runRealuse 실험 스위치(exp) 전달
//   it: deps.exp 또는 kit.exp가 켜져 있으면 createInteraction에 exp로 넘기고 없으면 넘기지 않는다

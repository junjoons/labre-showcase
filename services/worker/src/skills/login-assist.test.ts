// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 46개
// describe: assistLogin: 처음 화면이 모델이 필요 없는 화면이면 부르지 않는다 (D-646)
//   it: LMS 홈이면 reached, 결정자 0건, 도구 0건, 로그 0줄
//   it: 2차 인증 화면이면 기존 넘겨받기 길(secondFactor)로 돌려주고 결정자는 부르지 않는다
//   it: 비밀번호 칸이 보이는 로그인 주소면 모델 없이 그대로 돌려준다(잠금 판정은 runSkill 쪽)
//   it: 학번(계정) 고르기 화면이면 모델 없이 handoff(기존 pick 경로가 맡는다)
// describe: assistLogin: HY-ON 포털과 팝업 (D-646 장면 1)
//   it: 공지 팝업 둘과 만족도 조사 팝업: 체크박스·닫기 3번·LMS 바로가기 5동작으로 LMS에 닿는다. 누른 것은 left_click뿐이다
//   it: 팝업이 하나뿐이면 닫기와 바로가기 2동작으로 끝난다
//   it: 누른 뒤 가라앉기를 기다린다(SETTLE_QUIET_MS 2초 이상 시계가 간다)
//   it: 같은 이름 체크박스·닫기가 팝업마다 있어도(다른 노드) 되풀이로 거절하지 않는다. 같은 노드의 두 번째 누름만 거절한다
// describe: assistLogin: 비밀번호 변경 안내·동의·알 수 없는 화면·학교 차단 (D-646 장면 2~5)
//   it: 다음에 변경 버튼이 있는 안내 화면: skip_notice 한 번으로 LMS에 닿는다
//   it: 새 비밀번호 칸과 변경 버튼만 있으면(결정자가 handoff) 아무것도 누르지 않는다
//   it: 동의 화면(약관·개인정보 동의 체크박스와 확인)에서 결정자가 handoff면 누른 것 0건
//   it: 알 수 없는 화면(needs_student_unclear)과 본인 확인(needs_identity)은 handoff
//   it: 학교가 막은 화면(school_blocked)은 stop: 멈춘다
// describe: assistLogin: 코드 상태 문 거절 (D-646 장면 6)
//   it: 같은 노드(같은 ref·역할·이름)를 두 번 고르면 두 번째는 누르지 않는다
//   it: 모델이 답하는 사이 화면이 바뀌었으면(그 노드가 사라짐) 누르지 않는다(refused.stale)
//   it: 총 8번까지: 9번째 동작은 하지 않고 stopped(limit). 결정자도 8번만 불린다
//   it: 도구가 막으면(needs_approval·needs_human·denied·error) 그 동작은 일어나지 않았으니 같은 결정을 다시 시도하지 않고 handoff
//   it: 누른 뒤 주소가 학교 도메인 밖으로 나갔으면 즉시 중단하고 LMS 주소로 되돌아간다(offsite)
// describe: assistLogin: 결정자 실패·잘못된 결정·끄기 (D-646 장면 7)
//   it: 결정자가 시간 안에 안 돌아오면 stopped(timeout)
//   it: 결정자가 없으면(LABRE_LOGIN_ASSIST=0 등) 모델을 부르지 않고 stopped(off). 시작 로그도 없다
//   it: 예상 밖 던짐(읽기 실패)도 stopped(error)로 접는다
// describe: assistLogin: 모델에 가는 요약과 로그의 비밀 (D-646 장면 9)
//   it: 요약: 주소는 호스트+경로(쿼리·조각 없음, 긴 숫자 #), 제목·이름은 숫자 5자리 이상 #·60자, textbox는 role·이름만(값 없음), 체크박스는 선택 여부
//   it: 노드는 80개까지, 팝업(dialog) 안 노드를 먼저 싣는다(레이어 팝업이 문서 끝에 있어도 잘리지 않는다)
//   it: 모든 로그 줄은 ascii 코드와 호스트+경로뿐이다(버튼 이름·제목·학번·화면 글 없음)
//   it: 진짜 어댑터(가짜 Anthropic 클라이언트)에 가는 메시지: <page_data>로 감싸고 textbox 값·쿼리가 없다
// describe: budgeted: 호출 직전 비용 관문 (D-646 main.ts 배선)
//   it: 관문이 던지면 결정자를 부르지 않고 AssistAbort(guard)
//   it: 관문을 지나면 결정자를 한 번 부른다(비동기 관문도 기다린다)
// describe: assistLogin: 사실 확인과 done(이미 도착함) (D-649)
//   it: (1-나) 처음 화면이 사실 확인으로 이미 LMS면 결정자를 부르지 않고 reached: login_assist.start 없음, 클릭 0, 결정자 0
//   it: 확인이 false(401)면 지금처럼 모델을 부른다
//   it: (4) 처음 확인은 401, 모델이 done을 고르고 fresh 확인이 200이면 reached: 클릭 0, 코드에 already_at_lms, 로그는 start·end.reached
//   it: done을 골랐는데 fresh 확인도 실패면 성공이 아니다: refused.done_unverified, handoff, 클릭 0
//   it: 확인기가 없거나 sameOriginGet이 없거나 던지면 done은 성공이 아니다(모델 말만으로 성공 처리하지 않는다)
//   it: (4) 모델이 모달의 × 또는 닫기를 close_popup으로 눌러 모달이 사라지고 글자가 lms-home이면 사실 확인 없이도 reached
//   it: done은 click의 이유로 쓸 수 없고, done이 다른 이유를 달면 handoff(needs_student_unclear)로 접는다
//   it: done이어도 동의 없음(결정자 래퍼가 던짐)이면 모델 호출 0, 확인 호출은 첫 한 번뿐이고 클릭 0
//   it: 글자가 2차 인증이어도 LMS 호스트에서 사실 확인이 200이면 reached, 확인이 실패하면 지금처럼 secondFactor 넘겨받기다
//   it: 포털(SSO 밖 학교 호스트) 화면에서는 확인을 부르지 않는다: 기존 포털 팝업 장면은 확인기가 있어도 그대로 5동작
//   it: (5) 로그·결정자 입력·도구 입력에 API 본문이 없다. 새 로그 줄은 ascii 코드와 호스트+경로뿐이다

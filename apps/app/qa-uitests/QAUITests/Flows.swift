import XCTest

private func norm(_ s: String) -> String {
    s.split(whereSeparator: { $0.isWhitespace }).joined(separator: " ")
}

// 1. 온보딩 (스크립트가 앱을 지우고 다시 설치한 뒤 실행한다)
final class F1_Onboarding: QABase {
    func testFlow() {
        launch(nil, onboarded: false)
        tap(button("시작하기"), "시작 화면에서 시작하기")
        see(any("HY-ON 계정을"), "LMS 연결 화면 도착")
        let next = button("다음")
        see(next, "다음 버튼")
        check(!next.isEnabled, "빈 입력일 때 다음 비활성")
        tap(app.textFields["아이디"], "아이디 입력칸")
        app.textFields["아이디"].typeText("qa-user")
        tap(app.secureTextFields["비밀번호"], "비밀번호 입력칸")
        app.secureTextFields["비밀번호"].typeText("qa-pass")
        tap(any("보안 로그인"), "키보드 닫기")
        check(next.isEnabled, "입력 후 다음 활성")
        tap(next, "LMS 다음")
        // iOS 비밀번호 저장 제안(앱 접근성 트리에 "지금 안 함"으로 뜬다)은 닫는다. 앱과 무관한 시스템 창.
        let notNow = app.buttons["지금 안 함"]
        if notNow.waitForExistence(timeout: 6) { notNow.tap() }
        see(any("학과와 학년을"), "학과·학년 화면 도착")
        tap(button("전자공학부, 공과대학"), "학과 선택")
        tap(any("2학년", exact: true), "학년 선택")
        tap(button("다음"), "학과 다음")
        see(any("알림을 켜 주세요"), "알림 화면 도착")
        tap(button("알림 허용하기"), "알림 허용하기")
        allowSystemAlert()
        tap(button("Labre 시작하기"), "Labre 시작하기", timeout: 10)
        see(button("녹음"), "대화 화면 도착")
        see(any("이번 주 마감 3건 · 내일 1건"), "대화 헤더 부제")
    }
}

// 2. 대화: 브리핑·D-1 카드
final class F2_Chat: QABase {
    func testCards() {
        launch("/")
        see(button("녹음"), "대화 화면 도착")
        reveal(any("자세히", exact: true), "D-1 카드 표시", older: true)
        see(any("D-1", exact: true), "D-1 태그")
        reveal(any("월요일 브리핑"), "브리핑 카드 표시", older: true)
        see(any("브리핑 전체 보기"), "브리핑 링크")
        check(any("이번 주 마감 0건").exists == false, "브리핑 카드에 이번 주 마감이 있음")
    }

    // D-35: 입력창. 탭하면 녹음 버튼이 접히고, return 한 번은 줄바꿈 한 개, 비면 포커스를 잃을 때 접힌다.
    func testComposerExpand() {
        launch("/")
        see(button("녹음"), "대화 화면 도착")
        let tv = app.textViews.firstMatch
        let field = tv.waitForExistence(timeout: 8) ? tv : app.textFields.firstMatch
        tap(field, "입력칸 탭")
        gone(button("녹음"), "포커스하면 녹음 버튼이 접힘")
        check(button("보내기").exists, "펼친 상태에 보내기 버튼")
        field.typeText("가\n나")
        let value = (field.value as? String) ?? ""
        check(value == "가\n나", "return 한 번은 줄바꿈 한 개(값=\(value.debugDescription))")
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.2)).tap()
        Thread.sleep(forTimeInterval: 0.6)
        check(!button("녹음").exists, "글이 있으면 포커스를 잃어도 펼친 채")
        tap(button("보내기"), "보내기")
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.2)).tap()
        see(button("녹음"), "비어 있고 포커스가 없으면 접힘")
    }
}

// 3. 변경·확인 카드: 인라인 응답, 결과 문구, 되돌리기
final class F3_Cards: QABase {
    func testFlow() {
        launch("/")
        reveal(button("일정 바꾸기"), "변경 카드 도달", older: true)
        tap(button("일정 바꾸기"), "일정 바꾸기")
        see(any("로 바꿨어요"), "변경 결과 문구")
        tap(button("되돌리기"), "변경 되돌리기")
        see(button("일정 바꾸기"), "변경 되돌린 뒤 버튼 복귀")
        tap(button("무시"), "무시")
        see(any("일정을 유지해요"), "무시 결과 문구")
        tap(button("되돌리기"), "무시 되돌리기")
        see(button("무시"), "무시 되돌린 뒤 버튼 복귀")

        reveal(button("해당돼요"), "확인 카드 도달", older: false)
        tap(button("해당돼요"), "해당돼요")
        see(any("마감 목록에 넣었어요"), "해당돼요 결과 문구")
        tap(button("되돌리기"), "확인 되돌리기")
        tap(button("해당 안 돼요"), "해당 안 돼요")
        see(any("빼 드릴게요"), "해당 안 돼요 결과 문구")
        tap(button("되돌리기"), "해당 안 돼요 되돌리기")
        see(button("해당돼요"), "확인 되돌린 뒤 버튼 복귀")
    }
}

// 4. 승인 카드: 허용 범위, 승인, 거절
final class F4_Approval: QABase {
    func testApprove() {
        launch("/")
        reveal(button("승인"), "승인 카드 도달", older: true)
        let scope = any("이번 작업", exact: true)
        tap(scope, "허용 범위 이번 작업")
        check(scope.isSelected, "허용 범위 선택 표시")
        tap(button("승인"), "승인")
        see(any("라이브 뷰", exact: true), "승인 뒤 라이브 뷰 진입")
        tap(button("뒤로"), "라이브 뷰에서 돌아가기")
        reveal(any("이번 작업 범위로 승인했어요"), "승인 결과 문구 반영", older: true)
        gone(button("승인"), "승인 카드가 문장으로 대체")
    }

    func testDeny() {
        launch("/")
        reveal(button("승인"), "승인 카드 도달", older: true)
        tap(button("취소"), "승인 카드 취소")
        see(any("취소했어요. 제출하지 않았어요."), "거절 결과 문구")
        gone(button("승인"), "거절 뒤 카드 대체")
    }
}

// 5. 넘겨받기: 카드에서 라이브 뷰, 내가 할게, 돌아오기
final class F5_Handoff: QABase {
    func testFlow() {
        launch("/")
        reveal(button("라이브 뷰로 가기"), "넘겨받기 카드 도달", older: true)
        tap(button("라이브 뷰로 가기"), "라이브 뷰로 가기")
        see(any("보기 전용 · 에이전트가 작업 중"), "라이브 뷰 보기 전용 상태")
        tap(button("내가 할게"), "내가 할게")
        see(any("내가 조작 중 · 에이전트 멈춤"), "내가 조작 중 상태")
        see(button("다시 맡길게"), "버튼이 다시 맡길게로 바뀜")
        tap(button("뒤로"), "대화로 돌아가기")
        see(button("녹음"), "대화 화면 복귀")
    }
}

// 6. 이번 주, 마감 상세, 신고 시트, 닫기
final class F6_Week: QABase {
    func testFlow() {
        launch("/")
        tap(button("달력"), "달력 버튼")
        see(any("이번 주", exact: true), "이번 주 화면 도착")
        tap(button("회로이론 1주차 강의 영상"), "마감 행 열기")
        tap(button("나한테 해당 안 됨"), "상세에서 해당 안 됨")
        see(any("어떤 점이 안 맞나요?"), "신고 시트 표시")
        tap(button("취소"), "신고 시트 닫기")
        gone(any("어떤 점이 안 맞나요?"), "신고 시트 닫힘")
        tap(button("뒤로"), "상세에서 돌아가기")
        see(any("이번 주", exact: true), "이번 주 화면 복귀")
    }

    // 주 화면이 비어 있어도 상세 이후(신고 시트)는 확인할 수 있게 라우트로 직접 연다.
    func testReportSheet() {
        launch("/deadline/dl-circuit-w1")
        tap(button("나한테 해당 안 됨"), "상세에서 해당 안 됨")
        see(any("어떤 점이 안 맞나요?"), "신고 시트 표시")
        tap(button("취소"), "신고 시트 닫기")
        gone(any("어떤 점이 안 맞나요?"), "신고 시트 닫힘")
        see(button("나한테 해당 안 됨"), "닫은 뒤 상세 유지")
    }

    // 마감 상세: 끝까지 스크롤하면 확신도 카드가 CTA 바 위에 온전히 보인다.
    func testConfidenceAboveBar() {
        launch("/deadline/dl-circuit-w1")
        let meter = any("확신도 높음, 97점")
        see(meter, "확신도 미터 존재")
        let bar = button("LMS에서 영상 보기")
        for _ in 0..<4 { app.swipeUp() }
        check(meter.frame.maxY <= bar.frame.minY, "확신도 카드가 CTA 바 위에 보임")
    }
}

// 7. 설정: 항목 진입, 구독 해지 취소, 데이터 삭제
final class F7_Settings: QABase {
    func testFlow() throws {
        let env = ProcessInfo.processInfo.environment
        guard let title = env["QA_ERASE_TITLE"], let body = env["QA_ERASE_BODY"], !title.isEmpty, !body.isEmpty else {
            throw XCTSkip("DECISIONS 삭제 문구 환경변수 없음(qa-flows.sh로 실행)")
        }
        launch("/settings")
        see(any("연결된 데이터"), "설정 화면 도착")
        tap(button("무료·Plus 비교"), "무료·Plus 비교 진입")
        tap(button("뒤로"), "플랜 화면에서 돌아가기")

        reveal(button("금고"), "금고 진입 항목 도달", older: false)
        tap(button("금고"), "설정에서 금고 진입")
        see(any("금고", exact: true), "금고 화면 도착")
        tap(button("뒤로"), "금고에서 뒤로")
        see(any("연결된 데이터"), "금고에서 설정 복귀")

        reveal(button("구독 해지"), "구독 해지 버튼 도달", older: false)
        tap(button("구독 해지"), "구독 해지")
        see(any("구독을 해지할까요?"), "해지 시트 표시")
        tap(button("취소"), "해지 시트 취소")
        gone(any("구독을 해지할까요?"), "해지 시트 닫힘")
        see(button("구독 해지"), "취소 뒤 구독 상태 유지")

        reveal(button("내 데이터 모두 삭제"), "삭제 버튼 도달", older: false)
        tap(button("내 데이터 모두 삭제"), "내 데이터 모두 삭제")
        see(any(title, exact: true), "삭제 시트 제목")
        let head = String(norm(body).prefix(12))
        let bodyEl = app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", head)).firstMatch
        see(bodyEl, "삭제 시트 본문")
        if norm(bodyEl.label) != norm(body) {
            add(XCTAttachment(string: "actual: \(bodyEl.label)\nexpected: \(body)"))
            fail("삭제 문구가 DECISIONS와 불일치")
        }
        tap(button("모두 삭제"), "모두 삭제")
        see(button("시작하기"), "삭제 뒤 처음 화면")
    }
}

// 8. 금고: 시뮬레이터 Face ID 매치(스크립트가 match 알림을 주기적으로 보낸다) 후 목록 진입
final class F8_Vault: QABase {
    func testFlow() throws {
        launch("/vault")
        see(any("금고", exact: true), "금고 화면 도착")
        let ready = button("계정 추가")
        let code = button("적어 뒀어요")
        let err = app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@ OR label CONTAINS %@ OR label CONTAINS %@", "키체인", "Face ID를", "금고를 열지")).firstMatch
        let end = Date().addingTimeInterval(30)
        while !(ready.exists || code.exists || err.exists) && Date() < end {
            Thread.sleep(forTimeInterval: 0.5)
        }
        if err.exists {
            fail("금고 오류 문구: \(err.label)")
            return
        }
        // 복구 코드 화면이 막 그려진 직후의 탭은 앱이 못 받는 경우가 있어, 목록이 열릴 때까지 탭을 반복한다.
        let tapEnd = Date().addingTimeInterval(20)
        while !ready.exists && Date() < tapEnd {
            if code.exists && code.isHittable { code.tap() }
            _ = ready.waitForExistence(timeout: 2)
        }
        if !ready.exists {
            let labels = app.descendants(matching: .any).allElementsBoundByIndex.prefix(40).map { $0.label }.filter { !$0.isEmpty }
            add(XCTAttachment(string: "labels: \(labels)"))
            fail("금고 목록이 열리지 않음")
        }
        see(any("계정", exact: true), "계정 목록 섹션")
        see(button("모든 위임 끊기"), "금고 목록 화면 항목")
    }
}

// 9a. AI 데이터 공유 동의(D-11, 이름은 F1 뒤에 돌도록 F9a): 설정 토글 -> 동의 화면 -> 동의하면 켜짐, 끄면 철회. 나중에는 대화로.
final class F9a_Consent: QABase {
    /// 시각 인수용 캡처(xcresult 첨부 -> .qa/flow-shots). 이름으로 찾는다.
    private func keep(_ name: String) {
        Thread.sleep(forTimeInterval: 0.6)
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }

    func testSettingsToggle() {
        launch("/settings")
        see(any("연결된 데이터"), "설정 화면 도착")
        let sw = app.switches["AI 데이터 공유"]
        reveal(sw, "AI 데이터 공유 토글 도달", older: false)
        see(any("꺼짐", exact: true), "처음에는 꺼짐")
        keep("d11-settings-off")
        tap(sw, "토글 켜기")
        see(any("AI에게 맡기기 전에 확인해 주세요"), "동의 화면 표시")
        see(any("Anthropic(Claude)"), "Anthropic 문구")
        see(any("Kernel(미국)"), "Kernel 문구")
        see(any("평문은 AI에게 가지 않아요"), "평문 문구")
        tap(button("동의하고 계속"), "동의하고 계속")
        see(any("동의함 · v0-draft"), "설정에 동의 상태 표시")
        keep("d11-settings-on")
        tap(sw, "토글 끄기")
        see(any("꺼짐", exact: true), "철회 뒤 꺼짐")
        gone(any("동의함 · v0-draft"), "동의 상태 사라짐")
    }

    func testLater() {
        launch("/consent")
        see(any("AI에게 맡기기 전에 확인해 주세요"), "동의 화면 표시")
        tap(button("나중에 할게요"), "나중에 할게요")
        see(button("녹음"), "대화로 돌아감")
    }
}

// 9. 실기기 키체인(Q-15): 일반 빌드를 `devicectl ... --payload-url labre://vault`로 열어 둔 뒤 실행한다.
// 이미 떠 있는 앱에 붙어 상태 문구만 읽는다. Face ID는 사람이 승인한다.
final class F9_DeviceKeychain: QABase {
    func testState() throws {
        app = XCUIApplication(bundleIdentifier: kAppID)
        app.activate()
        see(any("금고", exact: true), "금고 화면 도착", timeout: 20)
        let ready = button("계정 추가")
        let code = button("적어 뒀어요")
        let off = app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "키체인")).firstMatch
        let end = Date().addingTimeInterval(90)
        while !(ready.exists || code.exists || off.exists) && Date() < end {
            Thread.sleep(forTimeInterval: 0.5)
        }
        if off.exists { XCTFail("STATE=keychain_off \(off.label)"); return }
        if code.exists { XCTFail("STATE=created_recovery_code (ok)"); return }
        if ready.exists { XCTFail("STATE=ready (ok)"); return }
        XCTFail("STATE=waiting")
    }
}

// 1b. 실학생 모양 픽스처(D-46): 이름·학과·학년이 없고 지난 마감이 섞인 한 주. 목 잔재(고정 부제, 가짜 해제, 구독 중 표시)가 없어야 한다.
final class F1b_RealStudent: QABase {
    private let real = ["-qaRealStudent", "1", "-qaChatFixture", "order"]

    private func keep(_ name: String) {
        Thread.sleep(forTimeInterval: 0.6)
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }

    func testHomeHeader() {
        launch("/", extra: real)
        see(any("이번 주 마감 4건 · 내일 2건"), "헤더 부제는 주간 데이터로 계산")
        gone(any("3건 · 내일 1건"), "고정 부제 없음")
        gone(button("MT 신청은요?"), "와이어프레임 칩 없음")
        gone(button("출결 알려줘"), "빠른 질문 칩 없음")
    }

    func testWeekAndBriefing() {
        launch("/week", extra: real)
        see(any("남은 마감 4건"), "지난 마감을 빼고 센 남은 마감")
        gone(any("에서 가져옴"), "출처 목록 상수 없음")
        launch("/briefing", extra: real)
        see(any("이번 주는 마감 4건이에요."), "이름 없는 인사")
        gone(any(" 님,"), "빈 이름 호칭 없음")
        gone(any("월요일 브리핑"), "수요일에 월요일 라벨 없음")
    }

    // D-74: 토론 표지, 열리는 날이 미래인 과제의 "시작 ~ 마감", 영상 길이(가짜 값)
    func testWeekLmsItems() {
        launch("/week", extra: real)
        see(any("토론"), "토론 표지")
        reveal(any("3/5(목) 시작 ~ 3/6(금) 17:00 마감"), "열리는 날이 미래인 과제", older: false)
        see(any("영상 52분"), "영상 길이")
        keep("d74-week-lms")
    }

    func testSettings() {
        launch("/settings", extra: real)
        see(any("마지막 동기화 오늘 10:30"), "실제 동기화 시각 한 줄")
        gone(button("해제"), "가짜 해제 버튼 없음")
        gone(button("다시 연결"), "가짜 다시 연결 버튼 없음")
        gone(any("1학년"), "1학년 대체값 없음")
        reveal(button("Plus 시작하기"), "구독 중이 아닌 무료 상태", older: false)
        gone(any("다음 결제"), "구독 중 문구 없음")
        gone(button("구독 해지"), "구독 해지 버튼 없음")
        keep("d46-settings-subscription")
    }
}

// 7b. 기억(D-58, F1_Onboarding보다 앞서면 온보딩 초기 상태가 깨지므로 F10이 아니라 F7b): 설정에서 기억 화면 진입, 하나 지우기·되돌리기, 전부 지우기, 대화의 기억 칩
final class F7b_Memory: QABase {
    private let chat = ["-qaChatFixture", "memory"]

    func testSettingsToList() {
        launch("/settings")
        see(any("연결된 데이터"), "설정 화면 도착")
        reveal(button("기억한 내용 보기"), "기억 진입 행 도달", older: false)
        tap(button("기억한 내용 보기"), "설정에서 기억 화면 진입")
        see(any("답은 세 줄 안으로 짧게"), "기억 목록")
        see(any("응답 규칙", exact: true), "응답 규칙 묶음")
        see(any("11월 9일 대화 · 직접 말함"), "날짜와 출처 줄")
        tap(button("뒤로"), "기억에서 뒤로")
        see(any("연결된 데이터"), "설정 복귀")
    }

    func testDeleteAndUndo() {
        launch("/memory")
        tap(any("이모지는 쓰지 않기"), "행 상세 열기")
        see(any("이 기억을 지울까요?"), "상세 시트")
        tap(button("지우기"), "지우기")
        see(any("지웠어요", exact: true), "되돌리기 바")
        gone(any("이모지는 쓰지 않기"), "지운 행이 목록에서 빠짐")
        tap(button("되돌리기"), "되돌리기")
        see(any("이모지는 쓰지 않기"), "되돌린 행이 돌아옴")
    }

    func testDeleteAll() {
        launch("/memory")
        reveal(button("기억 모두 지우기"), "전부 지우기 버튼 도달", older: false)
        tap(button("기억 모두 지우기"), "전부 지우기")
        see(any("기억을 모두 지울까요?"), "확인 시트")
        tap(button("취소"), "시트 취소")
        gone(any("기억을 모두 지울까요?"), "시트 닫힘")
        see(any("답은 세 줄 안으로 짧게"), "취소하면 기억 유지")
        reveal(button("기억 모두 지우기"), "전부 지우기 버튼 다시 도달", older: false)
        tap(button("기억 모두 지우기"), "전부 지우기 다시")
        see(any("기억을 모두 지울까요?"), "확인 시트 다시")
        tap(button("모두 지우기"), "모두 지우기 확인")
        see(any("아직 기억한 게 없어요"), "빈 상태")
    }

    func testChips() {
        launch("/", extra: chat)
        see(any("기억했어요 · 답은 세 줄 안으로 짧게"), "기억했어요 칩")
        see(any("잊었어요"), "잊었어요 칩")
        tap(button("보기"), "칩에서 기억 화면으로")
        see(any("답은 세 줄 안으로 짧게"), "기억 화면 도착")
    }

    func testForgottenUndo() {
        launch("/memory", extra: chat)
        tap(any("이모지는 쓰지 않기"), "행 상세 열기")
        tap(button("지우기"), "지우기")
        see(any("지웠어요", exact: true), "되돌리기 바")
        tap(button("뒤로"), "대화로 돌아가기")
        tap(button("되돌리기"), "칩의 되돌리기")
        see(any("되돌렸어요"), "칩이 되돌렸다고 알림")
    }
}

// 7c. 알림·루틴(D-60): 설정에서 화면 진입, 끄기, 지우기·되돌리기, 대화의 루틴 카드
final class F7c_Routines: QABase {
    private let chat = ["-qaChatFixture", "routine"]
    private let onceRow = "동아리 회의 알림, 11/10(화) 15:00 · 동아리 회의 알림"

    func testSettingsToList() {
        launch("/settings")
        see(any("연결된 데이터"), "설정 화면 도착")
        reveal(button("알림·루틴"), "알림·루틴 진입 행 도달", older: false)
        tap(button("알림·루틴"), "설정에서 알림·루틴 진입")
        see(any("기본 알림", exact: true), "기본 알림 묶음")
        see(any("마감 전날 저녁 묶음"), "기본 알림 행")
        see(any("내가 만든 루틴 (2/10)"), "켜진 루틴 개수")
        see(any(onceRow), "루틴 행")
        see(any("꺼져 있어요"), "꺼진 행")
        tap(button("뒤로"), "알림·루틴에서 뒤로")
        see(any("연결된 데이터"), "설정 복귀")
    }

    func testToggle() {
        launch("/routines")
        see(any(onceRow), "루틴 행")
        tap(any("동아리 회의 알림 켜기"), "끄기 스위치")
        see(any(onceRow + ", 꺼져 있어요"), "끈 행")
        see(any("내가 만든 루틴 (1/10)"), "켜진 개수 줄어듦")
        tap(any("동아리 회의 알림 켜기"), "다시 켜기")
        see(any(onceRow + ", 다음 11/10(화) 15:00"), "켠 행")
    }

    func testDeleteAndUndo() {
        launch("/routines")
        tap(any(onceRow), "행 상세 열기")
        see(any("이 루틴을 지울까요?"), "지우기 시트")
        tap(button("지우기"), "지우기")
        see(any("지웠어요", exact: true), "되돌리기 바")
        gone(any(onceRow), "지운 행이 목록에서 빠짐")
        tap(button("되돌리기"), "되돌리기")
        see(any(onceRow), "되돌린 행이 돌아옴")
    }

    func testChatCards() {
        launch("/", extra: chat)
        see(any("매주 월 09:00 · 이번 주 마감", exact: true), "루틴 카드 설명")
        see(any("다음: 11/16(월) 09:00"), "다음 실행")
        tap(button("끄기"), "카드에서 끄기")
        see(any("꺼짐", exact: true), "카드에 꺼짐 표시")
        see(any("알림을 취소했어요", exact: true), "취소 카드")
        tap(button("되돌리기"), "취소 카드 되돌리기")
        see(any("알림을 되돌렸어요"), "되돌림 알림")
        tap(button("알림·루틴 보기"), "카드에서 알림·루틴 화면으로")
        see(any("기본 알림", exact: true), "알림·루틴 화면 도착")
    }
}

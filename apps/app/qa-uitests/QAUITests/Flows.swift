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

// 2. 대화: 칩 질의, 브리핑·D-1 카드
final class F2_Chat: QABase {
    func testChips() {
        launch("/")
        see(button("녹음"), "대화 화면 도착")
        tap(button("이번 주 남은 마감"), "칩 이번 주 남은 마감")
        see(text(containing: ["이번 주 남은 마감"], anyOf: ["건이에요", "없어요"]), "이번 주 응답 표시")
        tap(button("다음 주 미리 보기"), "칩 다음 주 미리 보기")
        see(text(containing: ["다음 주 마감"]), "다음 주 응답 표시")
    }

    func testCards() {
        launch("/")
        see(button("녹음"), "대화 화면 도착")
        reveal(any("자세히", exact: true), "D-1 카드 표시", older: true)
        see(any("D-1", exact: true), "D-1 태그")
        reveal(any("월요일 브리핑"), "브리핑 카드 표시", older: true)
        see(any("브리핑 전체 보기"), "브리핑 링크")
        check(any("이번 주 마감 0건").exists == false, "브리핑 카드에 이번 주 마감이 있음")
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
        tap(button("변경"), "프로필 변경 진입")
        see(button("저장"), "학과 변경 화면")
        tap(button("뒤로"), "학과 변경에서 뒤로")
        see(any("연결된 데이터"), "설정 복귀")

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

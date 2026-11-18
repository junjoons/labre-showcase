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
        see(chatInput(), "대화 화면 도착")
        see(tab("대화"), "탭 바 대화 칸")
        see(any("이번 주 마감 3건 · 내일 1건"), "대화 헤더 부제")
    }
}

// 1c. 체험 모드(D-118): 학교 연결 화면에서 둘러보기 -> 확인 시트(취소는 그대로) -> 확인 -> 온보딩 끝 -> 대화 부제 -> 이번 주 머리.
// 목 제공자는 앱 안 메모리라 한 번의 실행 안에서 끝까지 간다. -qaRoute로 연결 화면에서 시작한다.
final class F1c_Demo: QABase {
    func testFlow() {
        launch("/onboarding/connect", onboarded: false)
        see(any("HY-ON 계정을"), "LMS 연결 화면 도착")
        tap(button("한양대 계정 없이 둘러보기"), "둘러보기")
        see(any("실제 학교 사이트에는 접속하지 않아요"), "확인 시트 문구")
        // 시각 확인용 캡처(d118). 경로는 TEST_RUNNER_QA_SHEET_SHOT로 받고 없으면 건너뛴다.
        if let path = ProcessInfo.processInfo.environment["QA_SHEET_SHOT"] {
            try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: path))
        }
        tap(button("취소"), "시트 취소")
        gone(any("실제 학교 사이트에는 접속하지 않아요"), "시트 닫힘")
        check(any("HY-ON 계정을").exists, "취소하면 연결 화면에 그대로")
        tap(button("한양대 계정 없이 둘러보기"), "둘러보기 다시")
        tap(button("체험으로 둘러보기"), "시트에서 확인")
        see(any("학과와 학년을"), "온보딩 다음 단계 도착")
        tap(button("전자공학부, 공과대학"), "학과 선택")
        tap(any("2학년", exact: true), "학년 선택")
        tap(button("다음"), "학과 다음")
        see(any("알림을 켜 주세요"), "알림 화면 도착")
        tap(button("알림 허용하기"), "알림 허용하기")
        allowSystemAlert()
        tap(button("Labre 시작하기"), "Labre 시작하기", timeout: 10)
        see(chatInput(), "대화 화면 도착")
        see(any("AI 비서 · 체험 자료"), "대화 부제에 체험 자료")
        tap(tab("이번 주"), "이번 주 탭")
        see(any("체험 자료예요"), "이번 주 머리에 체험 자료 한 줄")
    }
}

// 2. 대화: 브리핑·D-1 카드
final class F2_Chat: QABase {
    func testCards() {
        launch("/")
        see(chatInput(), "대화 화면 도착")
        reveal(any("자세히", exact: true), "D-1 카드 표시", older: true)
        see(any("D-1", exact: true), "D-1 태그")
        reveal(any("월요일 브리핑"), "브리핑 카드 표시", older: true)
        see(any("브리핑 전체 보기"), "브리핑 링크")
        check(any("이번 주 마감 0건").exists == false, "브리핑 카드에 이번 주 마감이 있음")
    }

    // D-35·D-90: 입력창. 왼쪽 + 원(파일 첨부)은 접히지 않고, 탭하면 보내기 버튼은 흐린(비활성) 채로 있다가 글이 있으면 활성이 된다.
    // return 한 번은 줄바꿈 한 개, 글이 있으면 포커스를 잃어도 보낼 수 있다.
    // D-89: 입력창 왼쪽 '녹음' 알약이 없다(녹음은 탭 바 칸 하나뿐).
    func testComposerExpand() {
        launch("/")
        see(chatInput(), "대화 화면 도착")
        check(app.buttons.matching(NSPredicate(format: "label == %@", "녹음")).count == 1, "녹음 버튼은 탭 바 칸 하나뿐(입력창 알약 없음)")
        let plus = button("파일 첨부")
        see(plus, "입력창 + 원(목 모드: 비활성으로 자리 유지)")
        check(!plus.isEnabled, "목 모드는 첨부가 안 되어 + 는 비활성")
        check(!button("보내기").isEnabled, "빈 칸이면 보내기 비활성(흐림)")
        let tv = app.textViews.firstMatch
        let field = tv.waitForExistence(timeout: 8) ? tv : app.textFields.firstMatch
        tap(field, "입력칸 탭")
        check(button("파일 첨부").exists, "입력 중에도 + 는 접히지 않는다")
        check(button("보내기").exists, "입력 중에도 보내기 원이 입력칸 안에 있다")
        check(!button("보내기").isEnabled, "글이 없으면 보내기는 계속 비활성")
        field.typeText("가\n나")
        let value = (field.value as? String) ?? ""
        check(value == "가\n나", "return 한 번은 줄바꿈 한 개(값=\(value.debugDescription))")
        check(button("보내기").isEnabled, "글이 있으면 보내기 활성")
        check(button("파일 첨부").exists, "글이 있어도 + 는 남아 있다")
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.2)).tap()
        Thread.sleep(forTimeInterval: 0.6)
        tap(button("보내기"), "보내기")
        see(any("가\n나"), "보낸 말풍선")
    }

    // D-90: 위쪽 가운데 제목 칩(접근성 라벨 'Labre, 설정')을 누르면 설정 탭이 열린다. 부제는 칩 아래 글자로 그대로 있다.
    func testTitleChipOpensSettings() {
        launch("/")
        see(chatInput(), "대화 화면 도착")
        see(any("이번 주 마감 3건 · 내일 1건"), "칩 아래 부제")
        tap(button("Labre, AI 비서, 설정"), "제목 칩")
        see(any("연결과 보안"), "설정 화면 도착")
        check(tab("설정").isSelected, "탭 바 설정 칸 선택")
    }

    // D-90: 첨부가 있으면 + 가 체크 표시와 '첨부 <이름>' 라벨이 된다(QA 정지 장면 -qaAttached 1).
    func testAttachedPlus() {
        launch("/", extra: ["-qaChatFixture", "markdown", "-qaAttachName", "memo.txt", "-qaAttachText", "hi", "-qaAttached", "1"])
        see(chatInput(), "대화 화면 도착")
        see(button("첨부 memo.txt"), "첨부 있음: + 가 '첨부 memo.txt'")
        check(button("첨부 memo.txt").isEnabled, "첨부가 되는 모드에서 + 는 활성")
    }
}

// D-195: 답변 말풍선 접근성. 링크 제목이 link 요소로 잡히고 누르면 열며, 칩은 header('과제, 2개'), 글머리 •는 요소가 아니다.
final class F2d_AnswerA11y: QABase {
    /// 화면 읽기 특성 중 header(1<<16). XCUITest 공개 API에는 특성이 없어 마지막 스냅샷의 traits를 읽는다.
    private func isHeader(_ e: XCUIElement) -> Bool {
        _ = try? e.snapshot()
        guard let snap = (e as NSObject).value(forKey: "lastSnapshot") as? NSObject,
              let traits = snap.value(forKey: "traits") as? UInt64 else { return false }
        return traits & (1 << 16) != 0
    }

    func testBubble() {
        launch("/", extra: ["-qaChatFixture", "ui2"])
        see(chatInput(), "대화 화면 도착")
        // 칩: header 요소, 읽는 말은 '과제, 2개'(아이콘·기호 없음)
        for name in ["과제, 2개", "출결 영상, 3개"] {
            let chip = any(name, exact: true)
            see(chip, "칩 \(name) 요소")
            check(isHeader(chip), "칩 \(name)이 header 특성")
        }
        // 글머리 •는 화면 읽기 요소가 아니다
        check(app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "•")).count == 0, "글머리 •가 요소로 잡힘")
        // 링크: 제목마다 link 요소
        let titles = ["회로이론 과제 3: 테브난 등가회로", "전자기학 보고서 2", "1차시", "2차시", "3차시", "퀴즈 4 범위 공지"]
        for t in titles {
            see(app.links.matching(NSPredicate(format: "label == %@", t)).firstMatch, "링크 \(t)가 link 요소")
        }
        // 누르면 연다(QA 빌드는 마지막으로 연 주소를 접근성 값으로 남긴다)
        let last = any("마지막으로 연 링크", exact: true)
        see(last, "시험 훅 요소")
        check((last.value as? String) == "없음", "처음에는 연 링크 없음")
        let link = app.links.matching(NSPredicate(format: "label == %@", "전자기학 보고서 2")).firstMatch
        reveal(link, "링크 보이기", older: true)
        link.tap()
        Thread.sleep(forTimeInterval: 0.5)
        check((any("마지막으로 연 링크", exact: true).value as? String) == "https://lms.example.com/a/4", "링크를 누르면 그 주소를 연다(값=\(String(describing: last.value)))")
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

// 4. 승인 카드(v3): 허용 범위 고르기 없음, 승인(1회)·거절 뒤 결과. 대기 승인은 입력창 위, 그동안 탭 바 내림(D-91)
final class F4_Approval: QABase {
    func testApprove() {
        launch("/")
        reveal(button("승인"), "승인 카드 도달", older: true)
        check(!any("허용 범위").exists && !any("이번 작업", exact: true).exists, "허용 범위 고르기 없음")
        tap(button("승인"), "승인")
        reveal(any("승인했어요. 이어서 진행할게요."), "승인 결과 문구", older: true)
        gone(button("승인"), "승인 카드가 문장으로 대체")
        check(!any("묻지 않").exists, "다음부터 묻지 않는다는 약속 없음")
    }

    func testDeny() {
        launch("/")
        reveal(button("승인"), "승인 카드 도달", older: true)
        tap(button("취소"), "승인 카드 취소")
        see(any("취소했어요. 제출하지 않았어요."), "거절 결과 문구")
        gone(button("승인"), "거절 뒤 카드 대체")
    }

    // 실제 대화 경로(고정 스냅샷): 가장 최근 대기 승인이 입력창 위에 서고 탭 바가 내려간다. 승인하면 카드가 빠지고 탭 바가 돌아온다.
    func testDockedApproval() {
        launch("/", extra: ["-qaChatFixture", "approval"])
        see(any("승인할까요?"), "입력창 위 승인 카드")
        see(button("승인"), "승인 버튼")
        check(button("승인").frame.maxY <= chatInput().frame.minY, "승인 카드가 입력창 위에 겹치지 않고 섬")
        gone(tab("대화"), "승인 대기 중 탭 바 내림")
        check(!button("중지").exists, "승인 대기 중 작업 카드 버튼 숨김")
        see(button("작업 중, 라이브 뷰 열기"), "작업 중 칩")
        tap(button("승인"), "승인")
        gone(any("승인할까요?"), "결정 뒤 승인 카드 빠짐")
        see(tab("대화"), "결정 뒤 탭 바 돌아옴")
        see(button("중지"), "결정 뒤 작업 카드 버튼 돌아옴")
    }

    // AI가 쓴 과제의 제출: 확인 두 개를 해야 승인이 열린다(규칙 4·Q-23)
    func testAiApproval() {
        launch("/", extra: ["-qaChatFixture", "aiApproval"])
        see(any("AI가 쓴 과제예요"), "AI 과제 확인 문구")
        check(!button("승인").isEnabled, "확인 전 승인 잠김")
        tap(any("AI 사용을 허용하는"), "허용 확인")
        check(!button("승인").isEnabled, "확인 하나로는 잠김")
        tap(any("AI 사용을 과제에 표기"), "표기 확인")
        check(button("승인").isEnabled, "확인 둘 뒤 승인 열림")
        tap(button("승인"), "승인")
        gone(any("승인할까요?"), "결정 뒤 승인 카드 빠짐")
    }

    // 작업 중 칩을 누르면 그 작업의 라이브 뷰, 시트에 진행 기록과 중지·내가 할게
    func testWorkingChip() {
        launch("/", extra: ["-qaChatFixture", "task"])
        see(any("작업 진행"), "작업 카드")
        see(button("라이브 뷰"), "작업 카드 라이브 뷰 버튼")
        tap(button("작업 중, 라이브 뷰 열기"), "작업 중 칩")
        see(any("라이브 뷰", exact: true), "라이브 뷰 도착")
        see(button("중지"), "시트 중지")
        see(button("내가 할게"), "시트 내가 할게")
        tap(button("뒤로"), "대화로 돌아가기")
        see(chatInput(), "대화 화면 복귀")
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
        see(chatInput(), "대화 화면 복귀")
    }
}

// 6. 이번 주, 마감 상세, 신고 시트, 닫기
final class F6_Week: QABase {
    func testFlow() {
        launch("/")
        see(chatInput(), "대화 화면 도착")
        check(!button("달력").exists, "대화 헤더에 달력 버튼 없음(탭이 맡음)")
        check(!button("설정").exists || button("설정").frame.minY > 600, "대화 헤더에 설정 버튼 없음(탭이 맡음)")
        tap(tab("이번 주"), "이번 주 탭")
        see(staticText("이번 주"), "이번 주 화면 도착")
        tap(button("회로이론 1주차 강의 영상"), "마감 행 열기")
        tap(button("나한테 해당 안 됨"), "상세에서 해당 안 됨")
        see(any("어떤 점이 안 맞나요?"), "신고 시트 표시")
        tap(button("취소"), "신고 시트 닫기")
        gone(any("어떤 점이 안 맞나요?"), "신고 시트 닫힘")
        tap(button("뒤로"), "상세에서 돌아가기")
        see(staticText("이번 주"), "이번 주 화면 복귀")
        check(tab("이번 주").isSelected, "탭 바 이번 주 칸이 선택된 채")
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
        see(any("연결과 보안"), "설정 화면 도착")
        check(tab("설정").isSelected, "탭 바 설정 칸 선택")
        reveal(button("금고"), "금고 진입 항목 도달", older: false)
        tap(button("금고"), "설정에서 금고 진입")
        see(any("금고", exact: true), "금고 화면 도착")
        check(tab("설정").isSelected, "금고에서도 탭 바 설정 칸이 선택된 채")
        tap(button("뒤로"), "금고에서 뒤로")
        see(any("연결과 보안"), "금고에서 설정 복귀")

        reveal(button("무료·Plus 비교"), "무료·Plus 비교 행 도달", older: false)
        tap(button("무료·Plus 비교"), "무료·Plus 비교 진입")
        tap(button("뒤로"), "플랜 화면에서 돌아가기")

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
        // 계정 삭제: 시트 안에 지워지는 것 목록과 재인증 안내가 있다.
        see(any("그리고 계정 자체예요"), "삭제 시트에 계정 자체가 지워진다는 안내")
        // 가짜 재인증과 가짜 접수를 거쳐 첫 화면으로 가서 접수 한 줄을 보인다.
        tap(button("모두 삭제"), "모두 삭제")
        see(button("시작하기"), "삭제 뒤 처음 화면")
        see(any("삭제를 접수했어요. 몇 분 안에 모두 지워져요."), "접수 안내 한 줄")
    }
}

// 7b. 삭제 재인증을 취소하면 아무것도 지우지 않는다(-qaDeleteCancel 1: 가짜 재인증이 취소를 돌려준다)
final class F7b_EraseCancel: QABase {
    func testFlow() throws {
        let env = ProcessInfo.processInfo.environment
        guard let title = env["QA_ERASE_TITLE"], !title.isEmpty else {
            throw XCTSkip("DECISIONS 삭제 문구 환경변수 없음(qa-flows.sh로 실행)")
        }
        launch("/settings", extra: ["-qaDeleteCancel", "1"])
        see(any("연결과 보안"), "설정 화면 도착")
        reveal(button("내 데이터 모두 삭제"), "삭제 버튼 도달", older: false)
        tap(button("내 데이터 모두 삭제"), "내 데이터 모두 삭제")
        see(any(title, exact: true), "삭제 시트 제목")
        tap(button("모두 삭제"), "모두 삭제(재인증 취소)")
        // 취소하면 시트가 그대로 있고 처음 화면으로 가지 않는다.
        see(button("모두 삭제"), "취소 뒤 시트 유지")
        gone(any("삭제를 접수했어요"), "접수 안내 없음")
        gone(button("시작하기"), "처음 화면으로 가지 않음")
        tap(button("취소"), "시트 닫기")
        see(any("연결과 보안"), "설정에 그대로 남음")
    }
}

// 119. 테스터 출시 리허설(D-119): 새 계정 체험 흐름을 한 줄로.
// 시작 -> 둘러보기(체험) -> 대화 질문·답 -> 이번 주 체험 자료 -> 녹음 동의(v3-rec, 문구까지만)
// -> 설정(체험 표시·의견 보내기) -> AI 데이터 공유 동의(v2-beta) -> 내 데이터 모두 삭제 -> 첫 화면.
// EXPO_PUBLIC_TESTER=1 + 두 주소를 준 QA 빌드가 필요하다. 캡처는 "d119-*" 이름으로 xcresult에 붙는다.
final class F119_TesterRehearsal: QABase {
    private func keep(_ name: String) {
        Thread.sleep(forTimeInterval: 0.6)
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }

    func testFlow() throws {
        let env = ProcessInfo.processInfo.environment
        guard let title = env["QA_ERASE_TITLE"], !title.isEmpty else {
            throw XCTSkip("DECISIONS 삭제 문구 환경변수 없음(qa-flows.sh로 실행)")
        }
        launch(nil, onboarded: false)
        // 로그인은 QA 목 제공자가 대신한다(실제 Apple 로그인은 카나리 단계). 시작 화면부터 체험 모드로.
        tap(button("시작하기"), "시작 화면에서 시작하기")
        see(any("HY-ON 계정을"), "LMS 연결 화면 도착")
        tap(button("한양대 계정 없이 둘러보기"), "둘러보기")
        see(any("실제 학교 사이트에는 접속하지 않아요"), "체험 확인 시트")
        keep("d119-2-demo-sheet")
        tap(button("체험으로 둘러보기"), "시트에서 확인")
        see(any("학과와 학년을"), "학과·학년 화면 도착")
        tap(button("전자공학부, 공과대학"), "학과 선택")
        tap(any("2학년", exact: true), "학년 선택")
        tap(button("다음"), "학과 다음")
        see(any("알림을 켜 주세요"), "알림 화면 도착")
        tap(button("알림 허용하기"), "알림 허용하기")
        allowSystemAlert()
        tap(button("Labre 시작하기"), "Labre 시작하기", timeout: 10)
        see(chatInput(), "대화 화면 도착")
        see(any("AI 비서 · 체험 자료"), "대화 부제에 체험 자료")
        // 대화: 마감 질문 -> 답(목 응답)
        let field = chatInput()
        tap(field, "입력칸")
        field.typeText("이번 주 마감 뭐 있어?")
        tap(button("보내기"), "보내기")
        see(any("이번 주 마감 뭐 있어?"), "보낸 말풍선")
        Thread.sleep(forTimeInterval: 2.5)
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.2)).tap()
        Thread.sleep(forTimeInterval: 0.6)
        see(any("이번 주 남은 마감 3건이에요"), "마감 답 말풍선")
        keep("d119-3-chat")
        // 이번 주
        tap(tab("이번 주"), "이번 주 탭")
        see(any("체험 자료예요"), "이번 주 머리에 체험 자료 한 줄")
        keep("d119-4-week")
        // 녹음: 동의 문구(v3-rec)까지만
        tap(tab("녹음"), "녹음 탭")
        tap(button("녹음 시작"), "녹음 시작")
        see(any("수업 녹음 허락"), "녹음 동의 문구")
        see(any("다글로가 받아쓰려고 가진 사본"), "v3-rec 넷째 줄")
        keep("d119-5-rec-consent")
        tap(button("취소"), "녹음 동의 취소")
        gone(any("수업 녹음 허락"), "문구 닫힘")
        // 설정
        tap(tab("설정"), "설정 탭")
        see(any("체험 자료로 보는 중"), "설정에 체험 표시")
        reveal(button("의견 보내기"), "의견 보내기 줄 도달", older: false)
        keep("d119-6-settings-feedback")
        // 테스트 안내(첫 로그인 뒤 자동 표시는 목 로그인에서 못 본다 -> 설정의 다시 보기로 같은 화면)
        tap(button("테스트 안내 다시 보기"), "테스트 안내 다시 보기")
        see(any("이렇게 써 보세요"), "테스트 안내 화면")
        keep("d119-1-notice")
        tap(button("시작하기"), "안내 닫기")
        see(any("체험 자료로 보는 중"), "설정으로 돌아옴")
        let sw = app.switches["AI 데이터 공유"]
        reveal(sw, "AI 데이터 공유 토글 도달", older: false)
        tap(sw, "토글 켜기")
        see(any("AI에게 맡기기 전에 확인해 주세요"), "동의 화면 표시")
        keep("d119-7-ai-consent")
        tap(button("동의하고 계속"), "동의하고 계속")
        see(any("동의함 · v2-beta"), "설정에 동의 v2-beta 표시")
        // 삭제
        reveal(button("내 데이터 모두 삭제"), "삭제 버튼 도달", older: false)
        tap(button("내 데이터 모두 삭제"), "내 데이터 모두 삭제")
        see(any(title, exact: true), "삭제 시트 제목")
        see(any("그리고 계정 자체예요"), "삭제 시트에 계정 자체")
        keep("d119-8-delete-sheet")
        tap(button("모두 삭제"), "모두 삭제(가짜 재인증)")
        see(button("시작하기"), "삭제 뒤 처음 화면")
        see(any("삭제를 접수했어요. 몇 분 안에 모두 지워져요."), "접수 안내 한 줄")
        keep("d119-9-after-delete")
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
        see(any("연결과 보안"), "설정 화면 도착")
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
        see(chatInput(), "대화로 돌아감")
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
        see(any("연결과 보안"), "설정 화면 도착")
        reveal(button("Labre가 기억하는 것"), "기억 진입 행 도달", older: false)
        see(any("Labre가 기억하는 것, 6개"), "기억 행 보조 문구 수")
        tap(button("Labre가 기억하는 것"), "설정에서 기억 화면 진입")
        see(any("답은 세 줄 안으로 짧게"), "기억 목록")
        check(tab("설정").isSelected, "기억 화면에서도 탭 바 설정 칸이 선택된 채")
        see(any("Labre가 기억하는 것", exact: true), "기억 화면 큰 제목")
        see(any("\u{201C}이모지 좀 빼줘\u{201D}"), "학생 말 인용")
        see(any("11월 9일 대화"), "날짜 줄")
        check(!any("응답 규칙", exact: true).exists, "묶음 머리 없음")
        tap(button("뒤로"), "기억에서 뒤로")
        see(any("연결과 보안"), "설정 복귀")
    }

    func testDeleteAndUndo() {
        launch("/memory")
        tap(button("지우기: 이모지는 쓰지 않기"), "지우기")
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
        check(tab("설정").isSelected, "칩에서 열어도 설정 칸이 선택됨")
    }

    func testForgottenUndo() {
        launch("/memory", extra: chat)
        tap(button("지우기: 이모지는 쓰지 않기"), "지우기")
        see(any("지웠어요", exact: true), "되돌리기 바")
        tap(button("뒤로"), "설정으로 돌아가기")
        see(any("연결과 보안"), "설정 복귀")
        tap(tab("대화"), "대화 탭")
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
        see(any("연결과 보안"), "설정 화면 도착")
        reveal(button("알림 루틴, 켜짐 2개"), "알림 루틴 진입 행 도달", older: false)
        tap(button("알림 루틴, 켜짐 2개"), "설정에서 알림 루틴 진입")
        see(any("기본 알림", exact: true), "기본 알림 묶음")
        see(any("마감 전날 저녁 묶음"), "기본 알림 행")
        see(any("내가 만든 루틴 2/10"), "켜진 루틴 개수")
        see(any(onceRow), "루틴 행")
        see(any("꺼져 있어요"), "꺼진 행")
        tap(button("뒤로"), "알림·루틴에서 뒤로")
        see(any("연결과 보안"), "설정 복귀")
    }

    func testToggle() {
        launch("/routines")
        see(any(onceRow), "루틴 행")
        tap(any("동아리 회의 알림 켜기"), "끄기 스위치")
        see(any(onceRow + ", 꺼져 있어요"), "끈 행")
        see(any("내가 만든 루틴 1/10"), "켜진 개수 줄어듦")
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
        check(tab("설정").isSelected, "루틴 화면에서도 탭 바 설정 칸이 선택됨")
    }
}


// 7d. 탭 바(D-89, F1_Onboarding보다 앞서면 온보딩 초기 상태가 깨지므로 F7d): 4칸 이동, 녹음 탭 대기 -> 녹음 중(탭을 옮겨도 유지) -> 수업 끝 -> 대기, 옛 URL 리다이렉트
final class F7d_Tabs: QABase {
    func testFourTabs() {
        launch("/")
        see(chatInput(), "대화 화면 도착")
        for name in ["대화", "이번 주", "녹음", "설정"] { see(tab(name), "탭 바 \(name) 칸") }
        check(tab("대화").isSelected, "처음에는 대화 칸 선택")
        tap(tab("이번 주"), "이번 주 탭")
        see(staticText("이번 주"), "이번 주 화면")
        check(tab("이번 주").isSelected, "이번 주 칸 선택")
        tap(tab("설정"), "설정 탭")
        see(any("연결과 보안"), "설정 화면")
        tap(tab("대화"), "대화 탭")
        see(chatInput(), "대화로 돌아옴(상태 유지)")
    }

    func testRecordTab() {
        launch("/record")
        see(staticText("수업 녹음"), "녹음 대기 화면 제목")
        check(tab("녹음").isSelected, "녹음 칸 선택")
        gone(button("수업 끝"), "대기에는 수업 끝 없음")
        tap(button("녹음 시작"), "녹음 시작")
        // D-214: 처음 녹음이면 책임 문구 시트 한 번(동의는 기기에 남아 다음 실행에는 안 나온다)
        if button("동의하고 녹음").waitForExistence(timeout: 3) {
            see(any("수업 녹음 허락"), "책임 문구: 허락은 학생 몫")
            tap(button("동의하고 녹음"), "동의하고 녹음")
        }
        see(button("수업 끝"), "녹음 중 화면")
        see(button("일시정지"), "일시정지 버튼")
        see(button("중요 표시"), "중요 표시 버튼(D-238)")
        // 탭을 옮겼다 와도 녹음 상태가 유지된다
        tap(tab("대화"), "대화 탭")
        see(chatInput(), "대화 화면")
        tap(tab("녹음"), "녹음 탭으로 복귀")
        see(button("수업 끝"), "녹음 상태 유지")
        gone(button("녹음 시작"), "다시 대기로 돌아가지 않음")
        tap(button("수업 끝"), "수업 끝")
        see(any("어느 수업이었어요?"), "수업 녹음 끝 화면: 과목 고르기(D-216)")
        see(any("정리가 끝나면 대화방에서 알려 드릴게요"), "정리 카드 자리(D-216)")
        tap(button("대화로 돌아가기"), "대화로 돌아가기")
        see(chatInput(), "대화 화면 도착")
        tap(tab("녹음"), "녹음 탭")
        see(button("녹음 시작"), "끝난 뒤 대기 상태로 돌아감")
    }

    func testLegacyUrls() {
        launch("/vault")
        see(any("금고", exact: true), "옛 /vault가 열림")
        check(tab("설정").isSelected, "설정 칸 선택")
        tap(button("뒤로"), "뒤로")
        see(any("연결과 보안"), "설정으로 돌아옴")
        launch("/memory")
        see(any("답은 세 줄 안으로 짧게"), "옛 /memory가 열림")
        launch("/routines")
        see(any("기본 알림", exact: true), "옛 /routines가 열림")
    }

    // 시각 인수용(lg-nav-scroll): 긴 목록(설정)을 올려 읽으면 탭 바가 줄어든다. 다시 내리면 돌아온다. 캡처는 xcresult 첨부(.qa/flow-shots)로 남긴다.
    func testScrollMinimizesTabBar() {
        launch("/settings")
        see(any("연결과 보안"), "설정 화면 도착")
        see(tab("설정"), "탭 바")
        let before = tab("대화").frame
        var shrunk = false
        for i in 0..<8 {
            app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.75)).press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)))
            Thread.sleep(forTimeInterval: 1.0)
            // 줄어든 탭 바에서는 선택하지 않은 칸이 접근성 트리에서 사라진다
            if !tab("대화").exists || tab("대화").frame != before { shrunk = true; break }
            _ = i
        }
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = "lg-nav-scroll"
        a.lifetime = .keepAlways
        add(a)
        check(shrunk, "스크롤하면 탭 바가 줄어듦")
        // 내렸다가 다시 올리면(위로 읽기) 시스템이 탭 바를 되돌린다
        for _ in 0..<3 { app.swipeUp() }
        Thread.sleep(forTimeInterval: 0.5)
        for _ in 0..<4 { app.swipeDown() }
        Thread.sleep(forTimeInterval: 1.0)
        let back = Date().addingTimeInterval(6)
        while !tab("대화").exists && Date() < back { Thread.sleep(forTimeInterval: 0.3) }
        check(tab("대화").exists && tab("대화").frame == before, "위로 올리면 탭 바가 돌아옴")
    }
}

// D-94: VoiceOver 라벨·순서. XCUITest가 보는 접근성 트리의 순서와 역할(탭 4칸, 위쪽 칩, 입력창, 승인 카드가 입력창보다 먼저).
final class F7e_VoiceOver: QABase {
    private func order(_ labels: [String]) -> [Int] {
        let buttons = app.buttons.allElementsBoundByIndex
        return labels.map { l in buttons.firstIndex(where: { $0.label == l }) ?? -1 }
    }

    func testChatLabelsAndOrder() {
        launch("/", extra: ["-qaChatFixture", "task"])
        see(chatInput(), "대화 화면 도착")
        for name in ["대화", "이번 주", "녹음", "설정"] {
            check(app.tabBars.buttons.matching(NSPredicate(format: "label == %@", name)).count == 1, "탭 바 \(name) 칸이 라벨 하나로 있음")
        }
        check(app.tabBars.buttons.count == 4, "탭 바는 4칸")
        let chip = button("Labre, AI 비서, 설정")
        let working = button("작업 중, 라이브 뷰 열기")
        see(chip, "제목 칩 라벨 'Labre, AI 비서, 설정'(역할 버튼)")
        see(working, "작업 중 칩 라벨(역할 버튼)")
        let plus = button("파일 첨부")
        let send = button("보내기")
        see(plus, "입력창 +(역할 버튼, 라벨 '파일 첨부')")
        see(send, "보내기(역할 버튼)")
        check(chatInput().exists, "입력칸이 있음")
        let idx = order(["Labre, AI 비서, 설정", "작업 중, 라이브 뷰 열기", "파일 첨부", "보내기"])
        check(!idx.contains(-1), "위 네 버튼이 접근성 트리에 모두 있음(\(idx))")
        check(idx[0] < idx[1], "제목 칩이 작업 중 칩보다 먼저(\(idx))")
        check(idx[1] < idx[2] && idx[2] < idx[3], "위쪽 칩이 입력창 +, 보내기보다 먼저 읽히고 + 가 보내기 앞(\(idx))")
        check(chip.frame.maxY <= plus.frame.minY, "칩은 화면에서도 입력창 위")
    }

    func testApprovalBeforeComposer() {
        launch("/", extra: ["-qaChatFixture", "approval"])
        see(any("승인할까요?"), "승인 카드")
        let idx = order(["승인", "파일 첨부", "보내기"])
        check(!idx.contains(-1), "승인·+·보내기가 접근성 트리에 모두 있음(\(idx))")
        check(idx[0] < idx[1] && idx[0] < idx[2], "승인 카드 버튼이 입력창 +, 보내기보다 먼저 읽힘(\(idx))")
        check(button("승인").frame.maxY <= chatInput().frame.minY, "화면에서도 승인 카드가 입력창 위")
        check(button("승인").isEnabled && button("취소").exists, "승인·취소 버튼 라벨")
    }
}

import XCTest

let kAppID = "app.labre.app"

// 흐름 공통 도구. 실패하면 단계 이름을 "STEP=<이름>"으로 남기고 캡처를 붙인 뒤 해당 테스트를 멈춘다.
// 요소는 앱 화면 코드의 문구·accessibilityLabel로만 찾는다(앱에 testID 없음). 페이지 덤프는 하지 않는다.
class QABase: XCTestCase {
    var app: XCUIApplication!
    private var cur = "시작"
    private var failedByStep = false

    override func tearDown() {
        // XCTest 내부 오류(tap 실패 등)로 끝난 경우에도 마지막 단계와 캡처를 남긴다.
        if let r = testRun, r.totalFailureCount > 0, !failedByStep {
            failedByStep = true
            attachShot()
            XCTFail("STEP=\(cur)")
        }
        super.tearDown()
    }

    private func attachShot() {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = "fail"
        a.lifetime = .keepAlways
        add(a)
    }

    override func setUp() {
        super.setUp()
        continueAfterFailure = false
        // 시스템 창(비밀번호 저장 제안, 알림 허용 등)이 탭을 가리면 닫는다. 앱 결함과 무관한 창만 대상.
        addUIInterruptionMonitor(withDescription: "system") { alert in
            for n in ["지금 안 함", "Not Now", "허용", "Allow", "확인", "OK"] where alert.buttons[n].exists {
                alert.buttons[n].tap()
                return true
            }
            return false
        }
    }

    func launch(_ route: String?, onboarded: Bool = true, extra: [String] = []) {
        app = XCUIApplication(bundleIdentifier: kAppID)
        if app.state != .notRunning { app.terminate() }
        var args: [String] = []
        if let r = route { args += ["-qaRoute", r] }
        if onboarded { args += ["-qaOnboarded", "1"] }
        args += extra
        app.launchArguments = args
        app.launch()
    }

    // MARK: 요소 찾기
    func any(_ s: String, exact: Bool = false) -> XCUIElement {
        let p = exact ? NSPredicate(format: "label == %@", s) : NSPredicate(format: "label CONTAINS %@", s)
        return app.descendants(matching: .any).matching(p).firstMatch
    }

    /// 버튼. 정확히 같은 라벨을 먼저, 없으면 포함하는 라벨.
    func button(_ s: String) -> XCUIElement {
        let exact = app.buttons.matching(NSPredicate(format: "label == %@", s)).firstMatch
        if exact.exists { return exact }
        return app.buttons.matching(NSPredicate(format: "label CONTAINS %@", s)).firstMatch
    }

    /// 탭 바 칸(대화·이번 주·녹음·설정). 시스템이 그리는 탭 바 안의 버튼.
    func tab(_ name: String) -> XCUIElement {
        app.tabBars.buttons.matching(NSPredicate(format: "label == %@", name)).firstMatch
    }

    /// 대화 화면 입력창(accessibilityLabel "메시지"). 대화 도착 확인에 쓴다.
    func chatInput() -> XCUIElement {
        let tv = app.textViews.firstMatch
        // 앱은 launch()가 돌아온(유휴) 뒤 약 1초 안에 첫 화면을 그린다. 한 번만 보면 그리기 전이라 textField로 잘못 고른다.
        if !tv.exists { _ = tv.waitForExistence(timeout: 5) }
        return tv.exists ? tv : app.textFields.firstMatch
    }

    /// 화면 안의 글자(탭 바 글자와 구분한다).
    func staticText(_ s: String) -> XCUIElement {
        app.staticTexts.matching(NSPredicate(format: "label == %@", s)).firstMatch
    }

    func text(containing parts: [String], anyOf alts: [String] = []) -> XCUIElement {
        var preds = parts.map { NSPredicate(format: "label CONTAINS %@", $0) }
        if !alts.isEmpty {
            preds.append(NSCompoundPredicate(orPredicateWithSubpredicates: alts.map { NSPredicate(format: "label CONTAINS %@", $0) }))
        }
        // 요소가 하나뿐인 복합 조건은 XCTest가 못 맞추는 경우가 있어 단일 조건은 그대로 쓴다.
        if preds.count == 1 { return app.staticTexts.matching(preds[0]).firstMatch }
        return app.staticTexts.matching(NSCompoundPredicate(andPredicateWithSubpredicates: preds)).firstMatch
    }

    // MARK: 단계
    func fail(_ step: String) {
        failedByStep = true
        attachShot()
        XCTFail("STEP=\(step)")
    }

    func see(_ e: XCUIElement, _ step: String, timeout: TimeInterval = 8) {
        cur = step
        if !e.waitForExistence(timeout: timeout) { fail(step) }
    }

    func tap(_ e: XCUIElement, _ step: String, timeout: TimeInterval = 8) {
        see(e, step, timeout: timeout)
        e.tap()
    }

    func gone(_ e: XCUIElement, _ step: String, timeout: TimeInterval = 6) {
        let end = Date().addingTimeInterval(timeout)
        while e.exists && Date() < end { Thread.sleep(forTimeInterval: 0.25) }
        if e.exists { fail(step) }
    }

    /// 화면 왼쪽 끝에서 오른쪽으로 밀기(iOS 뒤로 밀기). 1초 기다려 전환이 끝나게 한다(D-266).
    func swipeBackFromEdge() {
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.01, dy: 0.5))
            .press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.5)))
        Thread.sleep(forTimeInterval: 1)
    }

    func check(_ cond: Bool, _ step: String) {
        if !cond { fail(step) }
    }

    /// 화면에 보일 때까지 끌어서 스크롤. older=true는 손가락을 아래로(위쪽 내용 보기).
    func reveal(_ e: XCUIElement, _ step: String, older: Bool, max: Int = 14) {
        // 첫 화면이 그려지기 전에 끌기 시작하면 이미 보이는 대상을 지나쳐 버린다. 스크롤 영역이 뜰 때까지 먼저 기다린다.
        _ = app.scrollViews.firstMatch.waitForExistence(timeout: 5)
        // 위쪽 제목 칩과 아래 입력창·탭 바는 목록 위에 떠 있다. 그 뒤에 걸친 대상을 누르면 떠 있는 쪽이 눌리므로,
        // 보이게 된 뒤에는 가운데 띠로 조금씩 옮긴다.
        let top: CGFloat = 140, bottom = app.frame.height - 170
        func inBand() -> Bool {
            guard e.exists && e.isHittable else { return false }
            return e.frame.minY >= top && e.frame.maxY <= bottom
        }
        func drag(down: Bool, _ d: CGFloat) {
            let from = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: down ? 0.5 - d / 2 : 0.5 + d / 2))
            let to = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: down ? 0.5 + d / 2 : 0.5 - d / 2))
            from.press(forDuration: 0.05, thenDragTo: to)
            Thread.sleep(forTimeInterval: 0.4)
        }
        for _ in 0..<max {
            if inBand() { return }
            if e.exists && e.isHittable {
                drag(down: e.frame.minY < top, 0.15)
            } else {
                drag(down: older, 0.35)
            }
        }
        if !inBand() && !(e.exists && e.isHittable) { fail(step) }
    }

    /// 시스템 알림(알림 허용 등)이 있으면 허용 쪽 버튼을 누른다. 눌렀으면 true.
    @discardableResult
    func allowSystemAlert(timeout: TimeInterval = 6, prefer: [String] = ["허용", "Allow", "확인", "OK"]) -> Bool {
        let sb = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let alert = sb.alerts.firstMatch
        guard alert.waitForExistence(timeout: timeout) else {
            // 비밀번호 저장 제안은 alert가 아닌 시스템 시트일 수 있다.
            for name in prefer {
                let b = sb.buttons[name]
                if b.exists { b.tap(); return true }
            }
            return false
        }
        for name in prefer {
            let b = alert.buttons[name]
            if b.exists { b.tap(); return true }
        }
        alert.buttons.element(boundBy: alert.buttons.count - 1).tap()
        return true
    }
}

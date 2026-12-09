import ObjectiveC
import XCTest

// D-626 연결된 계정 흐름 통합 확인. QA 빌드의 메모리 금고 + 메모리 키체인(앱을 끄면 사라짐)으로 흐름을 끝까지 눌러 보고
// 흐름마다 누름·Face ID·화면 이동·직접 친 칸을 센다(시안 DESIGN-vault 3절 표와 대조). 값은 가짜다.
// Face ID 수는 QA 빌드 전용 카운터(vaultRuntime이 faceIdGate를 부를 때마다 하나, 접근성 라벨 "qa-gate-count N")로 센다.
// 시뮬레이터 Face ID는 스크립트(qa-flows.sh)가 1초마다 match 알림을 보내 통과시킨다.
// 측정 줄은 "MEASURE <흐름> taps=… faceid=… nav=… sheets=… fields=…"로 로그와 첨부에 남는다.
// 사진은 "flow-*" 이름으로 xcresult에 붙고, 접근성 덤프는 "ax-*" 첨부(가짜 비밀번호 문자열이 없어야 한다).

/// 눈에 띄는 가짜 값. 로그·접근성에서 grep으로 센다(0이어야 함).
let kFakeId = "student24"
let kFakePw = "FAKEPW-d626-QxZ"
let kFakePw2 = "FAKEPW-d626-NEW"

class AccountsBase: QABase {
    var taps = 0, fields = 0, navs = 0, sheets = 0, gate0 = 0, prompts = 0
    var flowName = ""
    /// 누른 뒤 기다리는 시간(유휴 대기를 끈 대화 시험에서 쓴다)
    var settle: TimeInterval = 0

    /// 화면 위 1pt 배지의 Face ID 호출 수. 시트(모달)가 떠 있으면 못 읽을 수 있어 일반 화면에서만 부른다.
    func gates(_ step: String = "Face ID 카운터 읽기") -> Int {
        let e = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "qa-gate-count ")).firstMatch
        see(e, step, timeout: 6)
        return Int(e.label.replacingOccurrences(of: "qa-gate-count ", with: "")) ?? -1
    }

    func begin(_ name: String) {
        flowName = name
        taps = 0; fields = 0; navs = 0; sheets = 0; prompts = 0
        gate0 = gates("\(name) 시작 카운터")
    }

    @discardableResult
    func end(_ target: String, latePrompt: Bool = false) -> String {
        // 저장 뒤 늦게 뜨는 iOS 암호 저장 제안도 이 흐름의 누름으로 센다
        if latePrompt { iosSavePrompt(wait: 4) }
        let fid = gates("\(flowName) 끝 카운터") - gate0
        let line = "MEASURE \(flowName) taps=\(taps) faceid=\(fid) nav=\(navs) sheets=\(sheets) fields=\(fields) iosPrompt=\(prompts) target=[\(target)]"
        print(line)
        let a = XCTAttachment(string: line)
        a.name = "measure-\(flowName)"
        a.lifetime = .keepAlways
        add(a)
        return line
    }

    /// 사용자 누름 한 번
    func utap(_ e: XCUIElement, _ step: String, timeout: TimeInterval = 8) {
        see(e, step, timeout: timeout)
        // iOS 암호 저장 제안이 단추를 가리면 먼저 닫는다(그 누름도 센다)
        let end = Date().addingTimeInterval(10)
        while !e.isHittable && Date() < end {
            if !iosSavePrompt(wait: 0.5) { Thread.sleep(forTimeInterval: 0.3) }
        }
        tap(e, step, timeout: timeout)
        taps += 1
        if settle > 0 { Thread.sleep(forTimeInterval: settle) }
    }

    /// iOS 암호 저장 제안('암호를 저장하겠습니까?')이 뜨면 '지금 안 함'을 누른다. 사용자 누름으로 센다(시안은 이 창 없음).
    @discardableResult
    func iosSavePrompt(_ shotName: String? = nil, wait: TimeInterval = 4) -> Bool {
        let sb = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let end = Date().addingTimeInterval(wait)
        repeat {
            for host in [sb, app!] {
                for n in ["지금 안 함", "Not Now"] {
                    let b = host.buttons[n]
                    if b.exists && b.isHittable {
                        if let s = shotName { keep(s, wait: 0.2) }
                        b.tap()
                        taps += 1
                        prompts += 1
                        // 닫히는 동안 같은 창을 두 번 세지 않게 사라질 때까지 기다린다
                        let gEnd = Date().addingTimeInterval(3)
                        while b.exists && Date() < gEnd { Thread.sleep(forTimeInterval: 0.2) }
                        Thread.sleep(forTimeInterval: 0.3)
                        return true
                    }
                }
            }
            Thread.sleep(forTimeInterval: 0.3)
        } while Date() < end
        return false
    }

    /// 키보드를 내린다(누름 1). 첫 키(글자)를 누르지 않도록 return류만 찾는다.
    func dismissKeyboard() {
        let k = app.keyboards.buttons.matching(NSPredicate(format: "label IN %@", ["return", "Return", "완료", "Done", "확인", "go", "Go", "이동"])).firstMatch
        if k.exists { k.tap(); taps += 1; Thread.sleep(forTimeInterval: 0.6) }
    }

    /// 같은 라벨 단추 중 지금 눌리는 가장 아래쪽 것(시트 단추)
    func lowestHittable(_ label: String) -> XCUIElement {
        let all = app.buttons.matching(NSPredicate(format: "label == %@", label)).allElementsBoundByIndex
        return all.filter { $0.isHittable }.max(by: { $0.frame.minY < $1.frame.minY }) ?? all.last ?? button(label)
    }

    /// 칸을 눌러(누름 1) 직접 친다(칸 1)
    func typeIn(_ e: XCUIElement, _ text: String, _ step: String) {
        utap(e, step)
        Thread.sleep(forTimeInterval: 0.3)
        e.typeText(text)
        fields += 1
    }

    func keep(_ name: String, wait: TimeInterval = 0.6) {
        Thread.sleep(forTimeInterval: wait)
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }

    /// 접근성 트리 전체(라벨·값)를 글로 붙인다. 스크립트가 가짜 비밀번호 문자열을 센다.
    func axDump(_ name: String) {
        let a = XCTAttachment(string: app.debugDescription)
        a.name = "ax-\(name)"
        a.lifetime = .keepAlways
        add(a)
    }

    func field(_ label: String) -> XCUIElement {
        let s = app.secureTextFields.matching(NSPredicate(format: "label == %@ OR placeholderValue == %@", label, label)).firstMatch
        if s.exists { return s }
        let t = app.textFields.matching(NSPredicate(format: "label == %@ OR placeholderValue == %@", label, label)).firstMatch
        if t.exists { return t }
        // 처음 그리기 전이면 잠깐 기다린다
        if s.waitForExistence(timeout: 2) { return s }
        return t
    }

    /// 아이디 칸(라벨 "아이디")
    func idField() -> XCUIElement { app.textFields.matching(NSPredicate(format: "label == %@", "아이디")).firstMatch }
    /// 비밀번호 칸(라벨 "비밀번호", 보안 칸)
    func pwField(_ label: String = "비밀번호") -> XCUIElement {
        app.secureTextFields.matching(NSPredicate(format: "label == %@", label)).firstMatch
    }

    /// 연결된 계정 목록에 도착
    func atList(_ step: String) {
        see(app.staticTexts.matching(NSPredicate(format: "label == %@", "연결된 계정")).firstMatch, step, timeout: 10)
    }

    /// 금고 오류 문구가 보이면 멈춘다
    func noVaultError(_ step: String) {
        let err = app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@ OR label CONTAINS %@ OR label CONTAINS %@", "키체인", "Face ID를", "열지 못했어요")).firstMatch
        if err.exists { fail("\(step): \(err.label)") }
    }

    /// 학교(한양대) 폼으로 처음 연결: 아이디·비밀번호 → 연결하기 → (복구 코드 시트) 적어 뒀어요/나중에
    func connectSchool(shots: Bool, later: Bool = false) {
        typeIn(idField(), kFakeId, "학교 아이디 칸")
        typeIn(pwField(), kFakePw, "학교 비밀번호 칸")
        if shots { keep("flow-01-school-form") }
        axDump("school-form")
        let go = button("연결하기")
        if !go.isHittable {
            // 키보드가 단추를 가리면 내린다(누름 1로 센다)
            dismissKeyboard()
        }
        utap(go, "연결하기")
        if shots {
            // '넣는 중…' 한 번의 Face ID 동안
            let busy = any("넣는 중")
            if busy.waitForExistence(timeout: 3) { keep("flow-02-connecting", wait: 0) }
        }
        let sheetEl = any("복구 코드를 한 번만 보여 드려요")
        see(sheetEl, "복구 코드 시트", timeout: 20)
        sheets += 1
        iosSavePrompt(shots ? "flow-03a-ios-save-prompt" : nil, wait: 7)
        if shots { keep("flow-03-recovery-sheet") }
        axDump("recovery-sheet")
        utap(button(later ? "나중에 만들게요" : "적어 뒀어요"), later ? "나중에 만들게요" : "적어 뒀어요")
        gone(sheetEl, "복구 코드 시트 닫힘", timeout: 8)
        noVaultError("연결 뒤 오류 없음")
    }
}

final class V626_Accounts: AccountsBase {
    /// 목록에서 주소 화면으로. 사이트를 하나 연결하면 목록의 '다른 사이트' 묶음이 '사이트 연결' 줄로 바뀌어
    /// 사이트 고르기 화면을 거친다(그 누름·이동도 센다).
    func openAddress(_ addr: XCUIElement, count: Bool = false) {
        for _ in 0..<4 where !(addr.exists && addr.isHittable) { app.swipeUp(); Thread.sleep(forTimeInterval: 0.4) }
        if addr.exists && addr.isHittable {
            if count { utap(addr, "목록에 없는 사이트") } else { addr.tap() }
            return
        }
        let via = app.buttons.matching(NSPredicate(format: "label CONTAINS %@ OR label CONTAINS %@", "사이트 연결", "사이트 더 보기")).firstMatch
        reveal(via, "사이트 연결 줄", older: true)
        if count { utap(via, "사이트 연결"); navs += 1 } else { via.tap() }
        let inSites = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "목록에 없는 사이트")).firstMatch
        see(inSites, "사이트 고르기의 목록에 없는 사이트")
        if count { utap(inSites, "목록에 없는 사이트") } else { inSites.tap() }
    }

    /// 설정에서 시작: A 학교 처음 → G 보기 → D 비밀번호만 → 끄기/켜기 → F 모두 멈춤/다시 켜기 → E 목록 사이트 → E′ 주소 → H 지우기
    func testSettingsFlows() {
        launch("/settings")
        see(any("연결과 보안"), "설정 화면 도착")
        let row = button("연결된 계정")
        reveal(row, "설정의 연결된 계정 줄", older: false)

        // A 학교 계정 처음(설정에서)
        begin("A")
        utap(row, "연결된 계정 줄")
        atList("목록 도착"); navs += 1
        connectSchool(shots: true)
        see(any("한양대 계정"), "목록에 학교 줄")
        keep("flow-04-list-toast", wait: 0.3)
        end("taps 6 faceid 1 nav 2 fields 2", latePrompt: true)

        // G 목록·상태 보기만(설정에서 목록 → 상세)
        tap(button("뒤로"), "목록에서 설정으로")
        see(any("연결과 보안"), "설정 복귀")
        begin("G")
        reveal(row, "설정의 연결된 계정 줄 2", older: false)
        utap(row, "연결된 계정 줄")
        atList("목록 도착 2"); navs += 1
        utap(button("한양대 계정"), "학교 줄 → 상세")
        see(any("자동 로그인"), "상세 도착"); navs += 1
        keep("flow-05-detail")
        end("taps 2 faceid 0 nav 2")

        // 사용 기록 열기 Face ID 0 은 목록에서(아래)

        // D 비밀번호만 바꾸기(상세에서 시작한 구간. 설정→상세 2누름·2이동은 G와 같다)
        begin("D-from-detail")
        utap(button("바꾸기"), "비밀번호 바꾸기 열기")
        see(any("새 비밀번호"), "새 비밀번호 시트"); sheets += 1
        typeIn(pwField("새 비밀번호"), kFakePw2, "새 비밀번호 칸")
        keep("flow-06-change-pw-sheet")
        axDump("change-pw")
        // 상세의 '바꾸기'(시트 뒤)와 시트의 '바꾸기' 중 눌리는 아래쪽 것
        let change = lowestHittable("바꾸기")
        utap(change, "시트의 바꾸기")
        // 토스트(2.5초)와 iOS 암호 갱신 제안 중 먼저 오는 것을 본다
        let toast = any("비밀번호를 바꿨어요")
        var sawToast = false
        let tEnd = Date().addingTimeInterval(15)
        while Date() < tEnd {
            if toast.exists { sawToast = true; keep("flow-06b-changed-toast", wait: 0); break }
            iosSavePrompt("flow-06a-ios-update-prompt", wait: 0.3)
        }
        check(sawToast, "바꿈 토스트")
        iosSavePrompt(wait: 3)
        end("D 전체 taps 5 faceid 1 nav 3 fields 1 (설정→상세 2누름 더함)", latePrompt: true)

        // 알아서 로그인 끄기(Face ID 0) → 켜기(Face ID 1)
        let sw = app.switches.firstMatch
        reveal(sw, "알아서 로그인 스위치", older: false)
        begin("auto-off")
        utap(sw, "알아서 로그인 끄기")
        Thread.sleep(forTimeInterval: 1.0)
        keep("flow-07-auto-off")
        end("faceid 0")
        begin("auto-on")
        utap(app.switches.firstMatch, "알아서 로그인 켜기")
        Thread.sleep(forTimeInterval: 2.5)
        keep("flow-08-auto-on")
        end("faceid 1")

        // 목록으로
        tap(button("뒤로"), "상세에서 목록으로")
        atList("목록 복귀")

        // 사용 기록 열기(Face ID 0)
        begin("G-log")
        let log = button("사용 기록")
        reveal(log, "사용 기록 줄", older: false)
        utap(log, "사용 기록 펼치기")
        Thread.sleep(forTimeInterval: 0.8)
        end("faceid 0")

        // F 모두 멈춘 뒤 다시 켜기: 멈추기(Face ID 0) → 다시 켜기(누름 1·Face ID 1·칸 0)
        begin("F-stop")
        let stop = button("모든 자동 로그인 멈추기")
        reveal(stop, "모두 멈추기 줄", older: false)
        utap(stop, "모든 자동 로그인 멈추기")
        see(any("모든 자동 로그인을 멈출까요?"), "멈추기 확인 시트"); sheets += 1
        keep("flow-09-stopall-confirm")
        utap(button("모두 멈추기"), "모두 멈추기")
        gone(any("모든 자동 로그인을 멈출까요?"), "시트 닫힘", timeout: 8)
        Thread.sleep(forTimeInterval: 0.8)
        end("faceid 0")
        // 멈춘 뒤 목록: 맨 위로
        for _ in 0..<3 { app.swipeDown() }
        keep("flow-10-stopped-list")
        axDump("stopped-list")
        begin("F")
        let restart = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "다시 켜기")).firstMatch
        reveal(restart, "모두 다시 켜기 단추", older: true)
        utap(restart, "모두 다시 켜기")
        Thread.sleep(forTimeInterval: 2.5)
        keep("flow-11-restarted")
        end("taps 1 faceid 1 fields 0")

        // E 다른 사이트(목록에서): 네이버 + → 폼 → 연결하기
        begin("E")
        let naver = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "네이버")).firstMatch
        reveal(naver, "네이버 줄", older: false)
        utap(naver, "네이버 고르기")
        see(idField(), "네이버 폼"); navs += 1
        typeIn(idField(), kFakeId, "네이버 아이디")
        typeIn(pwField(), kFakePw, "네이버 비밀번호")
        keep("flow-12-naver-form")
        let go = button("연결하기")
        if !go.isHittable { app.swipeUp(); taps += 1 }
        utap(go, "네이버 연결하기")
        iosSavePrompt()
        atList("연결 뒤 목록"); navs += 1
        see(any("네이버"), "목록에 네이버")
        noVaultError("네이버 연결 오류 없음")
        end("taps 6 faceid 1 nav 3 fields 2", latePrompt: true)

        // 사이트 고르기 화면 사진(줄을 못 찾으면 사진만 건너뛴다)
        let m = app.buttons.matching(NSPredicate(format: "label CONTAINS %@ OR label CONTAINS %@", "사이트 더 보기", "사이트 연결")).firstMatch
        for _ in 0..<4 where !(m.exists && m.isHittable) { app.swipeUp(); Thread.sleep(forTimeInterval: 0.4) }
        if m.exists && m.isHittable {
            m.tap()
            Thread.sleep(forTimeInterval: 1)
            keep("flow-13-sites")
            tap(button("뒤로"), "사이트 고르기에서 목록으로")
            atList("목록 복귀 2")
        } else {
            print("SKIP flow-13-sites: 사이트 고르기 줄 못 찾음")
        }

        // 6-4 틀린 입력(http 주소·빈 칸)은 Face ID를 부르지 않는다
        let addr = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "목록에 없는 사이트")).firstMatch
        begin("6-4")
        openAddress(addr)
        let site = app.textFields.matching(NSPredicate(format: "label == %@", "사이트 주소")).firstMatch
        see(site, "주소 칸")
        site.tap(); site.typeText("http://example.com/login")
        Thread.sleep(forTimeInterval: 0.6)
        keep("flow-14a-address-http")
        let go2 = button("연결하기")
        if go2.exists && go2.isHittable { go2.tap() }
        Thread.sleep(forTimeInterval: 1.5)
        tap(button("뒤로"), "주소 화면에서 뒤로")
        if !staticText("연결된 계정").waitForExistence(timeout: 2) { tap(button("뒤로"), "사이트 고르기에서 목록으로") }
        atList("목록 복귀 3")
        end("faceid 0")

        // E′ 다른 사이트(주소로): 붙여 넣은 링크 → origin만
        begin("E2")
        openAddress(addr, count: true)
        see(site, "주소 칸 2"); navs += 1
        typeIn(site, "https://www.dbpia.co.kr/member/login?ref=qa", "주소 붙여 넣기")
        see(any("뒤쪽 경로는 떼어 냈어요"), "경로 뗌 안내")
        keep("flow-14-address-origin")
        typeIn(idField(), kFakeId, "주소 아이디")
        typeIn(pwField(), kFakePw, "주소 비밀번호")
        let go3 = button("연결하기")
        if !go3.isHittable { app.swipeUp(); taps += 1 }
        utap(go3, "주소 연결하기")
        iosSavePrompt()
        atList("연결 뒤 목록 2"); navs += 1
        see(any("dbpia.co.kr"), "목록에 주소 사이트")
        axDump("after-address")
        end("taps 7 faceid 1 nav 3 fields 3", latePrompt: true)

        // H 계정 지우기(상세에서): 연결 끊고 지우기 → 끊고 지우기
        utap(app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "네이버")).firstMatch, "네이버 상세")
        see(any("자동 로그인"), "네이버 상세 도착")
        begin("H")
        let del = button("연결 끊고 지우기")
        reveal(del, "지우기 단추", older: false)
        utap(del, "연결 끊고 지우기")
        Thread.sleep(forTimeInterval: 0.6)
        sheets += 1
        keep("flow-15-delete-sheet")
        utap(button("끊고 지우기"), "끊고 지우기")
        atList("지운 뒤 목록")
        Thread.sleep(forTimeInterval: 0.6)
        keep("flow-16-after-delete")
        end("taps 2 faceid 0")
    }

    /// 6-8: 복구 코드 '나중에'를 고르면 목록에 '복구 코드 없음 · 만들기'
    func testRecoveryLater() {
        launch("/settings/vault")
        atList("목록 도착")
        begin("recovery-later")
        connectSchool(shots: false, later: true)
        // 줄 아래 글은 접근성 값(accessibilityValue)으로 읽힌다
        let none = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@ OR value CONTAINS %@", "복구 코드 없음", "복구 코드 없음")).firstMatch
        reveal(none, "복구 코드 없음 줄", older: false)
        keep("flow-17-recovery-none")
        axDump("recovery-none")
        end("faceid 1")
    }
}

/// 대화 장면은 단계 표시가 계속 움직여 XCTest의 유휴 대기(동작마다 최대 120초)가 끝나지 않는다.
/// 이 클래스에서만 유휴 대기를 끄고 동작 뒤에 짧게 직접 기다린다(V626_Chat은 이름순으로 마지막에 돈다).
private func disableQuiescenceWait() {
    guard let cls = objc_getClass("XCUIApplicationProcess") as? AnyClass else { return }
    if let m = class_getInstanceMethod(cls, NSSelectorFromString("waitForQuiescenceIncludingAnimationsIdle:")) {
        let b: @convention(block) (AnyObject, Bool) -> Void = { _, _ in }
        method_setImplementation(m, imp_implementationWithBlock(b))
    }
    if let m = class_getInstanceMethod(cls, NSSelectorFromString("waitForQuiescenceIncludingAnimationsIdle:isPreEvent:")) {
        let b: @convention(block) (AnyObject, Bool, Bool) -> Void = { _, _, _ in }
        method_setImplementation(m, imp_implementationWithBlock(b))
    }
}

final class V626_Chat: AccountsBase {
    override func setUp() {
        super.setUp()
        disableQuiescenceWait()
        settle = 0.6
    }
    /// B 대화 카드로 처음(한양대 카드)
    func testCardFirst() {
        launch("/", extra: ["-qaChatCard", "hanyang-connect", "-qaChatAccounts", "1"])
        see(chatInput(), "대화 도착")
        let id = idField()
        reveal(id, "카드 아이디 칸", older: true)
        begin("B")
        typeIn(id, kFakeId, "카드 아이디")
        typeIn(pwField(), kFakePw, "카드 비밀번호")
        keep("flow-20-chat-card-filled")
        let go = button("연결하기")
        if !go.isHittable { dismissKeyboard() }
        print("CARD-GO frame=\(go.frame) hittable=\(go.isHittable)")
        utap(go, "카드 연결하기")
        keep("flow-chat-after-tap", wait: 1.0)
        iosSavePrompt("flow-21a-chat-ios-prompt")
        // 처음이면 복구 코드 시트가 뜬다(금고 키를 처음 만들 때)
        let sheetEl = any("복구 코드를 한 번만 보여 드려요")
        if sheetEl.waitForExistence(timeout: 15) {
            sheets += 1
            keep("flow-21-chat-recovery")
            utap(button("적어 뒀어요"), "적어 뒀어요")
            gone(sheetEl, "시트 닫힘", timeout: 8)
        }
        iosSavePrompt(wait: 1.5)
        see(any("연결됨"), "카드 접힘(연결됨)", timeout: 15)
        keep("flow-22-chat-saved")
        axDump("chat-saved")
        end("taps 4 faceid 1 nav 0 fields 2", latePrompt: true)
    }

    /// C 비밀번호 틀려 멈춤 → 고치기(대화). 학교를 먼저 연결해 둔다(설정 화면, 측정 밖).
    func testFixPassword() {
        launch("/settings/vault", extra: ["-qaChatCard", "fix-password", "-qaChatAccounts", "1"])
        atList("목록 도착")
        connectSchool(shots: false)
        // 하위 화면은 탭 바를 내린다. 설정으로 돌아가 대화 탭으로 간다(측정 밖)
        iosSavePrompt(wait: 2)
        tap(button("뒤로"), "목록에서 설정으로")
        tap(tab("대화"), "대화 탭")
        see(chatInput(), "대화 도착")
        let pw = pwField("새 비밀번호").exists ? pwField("새 비밀번호") : pwField()
        reveal(pw, "고치기 카드 칸", older: true)
        begin("C")
        typeIn(pw, kFakePw2, "새 비밀번호")
        keep("flow-23-chat-fix")
        let go = button("바꾸고 이어 하기")
        if !go.isHittable { dismissKeyboard() }
        utap(go, "바꾸고 이어 하기")
        iosSavePrompt()
        Thread.sleep(forTimeInterval: 3)
        keep("flow-24-chat-fixed")
        axDump("chat-fixed")
        end("taps 2 faceid 1 fields 1", latePrompt: true)
    }

    /// E″ 대화에서 말로(+ 메뉴): + → 계정 연결 → 네이버 → 카드 → 저장 → 접힘
    func testPlusMenu() {
        launch("/", extra: ["-qaChatFixture", "empty", "-qaChatAccounts", "1"])
        see(chatInput(), "대화 도착")
        begin("E3")
        let plus = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "첨부")).firstMatch
        utap(plus, "+ 단추")
        see(any("계정 연결"), "+ 메뉴")
        keep("flow-25-plus-menu")
        utap(app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "계정 연결")).firstMatch, "계정 연결")
        see(any("어느 계정을 연결할까요?"), "사이트 고르기 시트"); sheets += 1
        keep("flow-26-chat-picker")
        utap(app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "네이버")).firstMatch, "네이버 고르기")
        let id = idField()
        reveal(id, "카드 아이디 칸", older: true)
        keep("flow-27-chat-card")
        typeIn(id, kFakeId, "카드 아이디")
        typeIn(pwField(), kFakePw, "카드 비밀번호")
        let go = button("연결하기")
        if !go.isHittable { dismissKeyboard() }
        print("CARD-GO frame=\(go.frame) hittable=\(go.isHittable)")
        utap(go, "카드 연결하기")
        keep("flow-chat-after-tap", wait: 1.0)
        iosSavePrompt()
        let sheetEl = any("복구 코드를 한 번만 보여 드려요")
        if sheetEl.waitForExistence(timeout: 15) {
            sheets += 1
            utap(button("적어 뒀어요"), "적어 뒀어요")
            gone(sheetEl, "시트 닫힘", timeout: 8)
        }
        iosSavePrompt(wait: 1.5)
        see(any("연결됨"), "카드 접힘(연결됨)", timeout: 15)
        keep("flow-28-chat-collapsed")
        axDump("chat-plus-saved")
        // 6-11: 대화 화면 글에 아이디·비밀번호·주소가 없다
        let leak = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@ OR label CONTAINS %@ OR label CONTAINS %@ OR value CONTAINS %@", kFakeId, kFakePw, "https://", kFakePw)).count
        print("LEAK6-11 count=\(leak)")
        end("taps 3 faceid 1 fields 2", latePrompt: true)
    }
}

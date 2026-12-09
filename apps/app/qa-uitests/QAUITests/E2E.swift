import XCTest

// 전체 경로 시험(E-07). `pnpm live:e2e`가 워커와 가상 학생을 준비하고 TEST_RUNNER_QA_* 환경으로 부른다.
// 환경이 없으면 건너뛴다(qa-flows.sh의 일반 흐름 시험에는 영향 없음).
// 앱은 QA 빌드의 launch arg(-qaSupabaseUrl -qaAnonKey -qaToken)로 Supabase 모드가 된다.

private func env(_ key: String) -> String? {
    let v = ProcessInfo.processInfo.environment[key]
    return (v?.isEmpty == false) ? v : nil
}

class E2EBase: QABase {
    /// 환경이 없으면 시험을 건너뛴다. 있으면 (url, anon, token).
    func session() throws -> (String, String, String) {
        guard let url = env("QA_SUPABASE_URL"), let anon = env("QA_ANON_KEY"), let token = env("QA_TOKEN") else {
            throw XCTSkip("live:e2e 환경 없음")
        }
        return (url, anon, token)
    }

    func launchLive(attach: (name: String, text: String)? = nil, route: String = "/") throws {
        let (url, anon, token) = try session()
        app = XCUIApplication(bundleIdentifier: kAppID)
        if app.state != .notRunning { app.terminate() }
        var args = ["-qaRoute", route, "-qaOnboarded", "1", "-qaSupabaseUrl", url, "-qaAnonKey", anon, "-qaToken", token]
        if let a = attach { args += ["-qaAttachName", a.name, "-qaAttachText", a.text] }
        app.launchArguments = args
        app.launch()
    }

    /// 메시지를 입력창에 쓰고 보낸다.
    func send(_ message: String) {
        // 여러 줄 입력이라 textView로 잡히지만, 종류가 달라도 입력창 하나뿐이다.
        let tv = app.textViews.firstMatch
        let box = tv.waitForExistence(timeout: 8) ? tv : app.textFields.firstMatch
        tap(box, "메시지 입력창")
        box.typeText(message)
        tap(button("보내기"), "보내기")
        // D-11: 첫 작업 전 AI 데이터 공유 동의 화면이 뜨면 동의한다. 동의 뒤 미뤄 둔 말이 이어서 간다.
        let agree = button("동의하고 계속")
        if agree.waitForExistence(timeout: 4) { agree.tap() }
    }

    /// 승인 카드가 뜨는 대로 승인한다. 결과 카드가 먼저 오면 멈춘다. 승인한 횟수를 돌려준다.
    func approveUntilResult(timeout: TimeInterval) -> Int {
        let end = Date().addingTimeInterval(timeout)
        let approve = any("승인할까요?")
        let done = any("완료", exact: true)
        var count = 0
        while Date() < end {
            if done.exists { return count }
            if approve.exists, button("승인").exists {
                button("승인").tap()
                count += 1
                Thread.sleep(forTimeInterval: 2)
                continue
            }
            Thread.sleep(forTimeInterval: 1)
        }
        return count
    }
}

// 시험 1: 공개 페이지 제목 -> 진행 타임라인 -> 결과 카드에 실제 제목
final class E2E_PublicTitle: E2EBase {
    func testFlow() throws {
        try launchLive()
        see(chatInput(), "대화 화면 도착")
        let message = env("QA_MESSAGE") ?? "공개 페이지 제목을 알려줘"
        send(message)
        see(any(message), "내 말풍선", timeout: 20)
        see(any("작업 진행"), "진행 타임라인 카드", timeout: 120)
        see(any("완료", exact: true), "결과 카드", timeout: 240)
        let expected = env("QA_EXPECT_TITLE") ?? "Example Domain"
        see(any(expected), "결과 카드에 실제 제목", timeout: 5)
    }
}

// 시험 2·3: 로컬 업로드 시험 페이지 -> 승인 카드 -> 탭하면 이어짐. 올라간 파일은 페이지 쪽(워커 프로세스)이 확인한다.
final class E2E_Upload: E2EBase {
    func testFlow() throws {
        let name = env("QA_ATTACH_NAME") ?? "e2e-attach.txt"
        try launchLive(attach: (name, env("QA_ATTACH_TEXT") ?? "e2e"))
        see(chatInput(), "대화 화면 도착")
        tap(button("파일 첨부"), "파일 첨부 버튼")
        see(button("첨부 \(name)"), "첨부 표시")
        let message = env("QA_MESSAGE") ?? "시험 페이지에 첨부한 파일을 올려줘"
        send(message)
        see(any(message), "내 말풍선", timeout: 20)
        see(any("작업 진행"), "진행 타임라인 카드", timeout: 120)
        see(any("승인할까요?"), "승인 카드", timeout: 240)
        let approved = approveUntilResult(timeout: 240)
        check(approved >= 1, "승인 탭")
        see(any("완료", exact: true), "승인 뒤 결과 카드", timeout: 5)
    }
}

// 준비 점검(모델·브라우저 비용 없음): Supabase 모드 대화가 뜨고, 보내기·첨부·Realtime 반영이 된다.
// 워커가 없으니 답은 오지 않는다. 행 확인은 live:e2e --dry가 DB에서 한다.
final class E2E_Smoke: E2EBase {
    func testFlow() throws {
        guard env("QA_DRY") == "1" else { throw XCTSkip("--dry 전용") }
        let name = env("QA_ATTACH_NAME") ?? "e2e-attach.txt"
        try launchLive(attach: (name, env("QA_ATTACH_TEXT") ?? "e2e"))
        see(chatInput(), "대화 화면 도착")
        let plain = "공개 페이지 제목을 알려줘 점검"
        send(plain)
        see(any(plain), "한글 메시지가 입력되고 내 말풍선으로 돌아옴", timeout: 20)
        tap(button("파일 첨부"), "파일 첨부 버튼")
        see(button("첨부 \(name)"), "첨부 표시")
        let withFile = "첨부 점검 메시지"
        send(withFile)
        see(any(withFile), "첨부와 보낸 말풍선", timeout: 20)
        see(any("작업 진행"), "첨부 작업 카드", timeout: 20)
    }
}

// E-10: 실제 LMS 마감(pnpm live:hy-items가 labre-dev 개발자 계정에 넣은 행)이 이번 주 화면에 나온다.
// `node scripts/qa/hy-items-ui.mjs`가 건수를 QA_EXPECT_COUNT로 넘긴다. 제목은 비교하지 않고 건수만 본다.
final class E2E_RealItems: E2EBase {
    func testFlow() throws {
        guard let expected = env("QA_EXPECT_COUNT") else { throw XCTSkip("hy-items-ui 환경 없음") }
        try launchLive(route: "/week")
        see(any("이번 주", exact: true), "이번 주 화면 도착")
        let sub = expected == "0" ? "남은 마감 없음" : "남은 마감 \(expected)건"
        see(any(sub), "실제 마감 건수 \(expected)", timeout: 20)
        if let next = env("QA_EXPECT_NEXT") {
            tap(button("다음 주"), "다음 주 탭")
            see(any(" · 마감 \(next)건"), "다음 주 실제 마감 건수 \(next)", timeout: 20)
        }
    }
}

// D-03(D-626에서 새 화면에 맞춤): 설정 > 연결된 계정 > 목록에 없는 사이트(주소로 넣기)에서 가상 학생 세션으로
// '알아서 로그인'(auto) 항목을 저장한다. 값은 가짜다. 항목 이름은 앱이 주소의 도메인으로 정한다(customLogin).
// `node scripts/qa/vault-ui.mjs`가 가상 학생을 만들어 부르고, 끝난 뒤 labre-dev의 vault_items·vault_grants 행
// (보안 관련: 생략)을 확인하고 학생을 지운다.
final class E2E_VaultAuto: E2EBase {
    func testFlow() throws {
        guard let label = env("QA_VAULT_LABEL"), let origin = env("QA_VAULT_ORIGIN"),
              let user = env("QA_VAULT_USER"), let pass = env("QA_VAULT_PASS") else {
            throw XCTSkip("vault-ui 환경 없음")
        }
        try launchLive(route: "/settings")
        see(any("연결과 보안"), "설정 화면 도착", timeout: 20)
        reveal(button("연결된 계정"), "연결된 계정 진입 항목 도달", older: false)
        tap(button("연결된 계정"), "설정에서 연결된 계정 진입")
        see(staticText("연결된 계정"), "연결된 계정 화면 도착", timeout: 20)

        let addr = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "목록에 없는 사이트")).firstMatch
        reveal(addr, "목록에 없는 사이트 줄", older: false)
        tap(addr, "목록에 없는 사이트")
        let site = app.textFields.matching(NSPredicate(format: "label == %@", "사이트 주소")).firstMatch
        tap(site, "사이트 주소 칸")
        site.typeText(origin)
        let id = app.textFields.matching(NSPredicate(format: "label == %@", "아이디")).firstMatch
        tap(id, "아이디 칸")
        id.typeText(user)
        let pw = app.secureTextFields.matching(NSPredicate(format: "label == %@", "비밀번호")).firstMatch
        tap(pw, "비밀번호 칸")
        pw.typeText(pass)
        let go = button("연결하기")
        if !go.isHittable { app.swipeUp() }
        tap(go, "연결하기")

        // 새 학생이라 금고 키와 복구 사본이 새로 생기고 복구 코드 시트가 한 번 뜬다(D-619).
        let code = button("적어 뒀어요")
        let err = app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@ OR label CONTAINS %@ OR label CONTAINS %@ OR label CONTAINS %@", "키체인", "Face ID를", "열지 못했어요", "아직 쓸 수 없어요")).firstMatch
        let end = Date().addingTimeInterval(40)
        while !(code.exists || err.exists) && Date() < end {
            Thread.sleep(forTimeInterval: 0.5)
        }
        if err.exists { fail("금고 오류 문구: \(err.label)"); return }
        tap(code, "적어 뒀어요", timeout: 2)

        // 저장되면 목록으로 돌아가 항목(도메인 이름)이 보인다.
        see(staticText("연결된 계정"), "저장 뒤 목록", timeout: 15)
        let saved = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", label)).firstMatch
        reveal(saved, "저장한 항목이 목록에 보임", older: false)
        check(!err.exists, "저장 오류 문구 없음")
    }
}

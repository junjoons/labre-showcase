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
    }

    /// 승인 카드가 뜨는 대로 승인한다. 결과 카드가 먼저 오면 멈춘다. 승인한 횟수를 돌려준다.
    func approveUntilResult(timeout: TimeInterval) -> Int {
        let end = Date().addingTimeInterval(timeout)
        let approve = any("승인 필요")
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
        see(button("녹음"), "대화 화면 도착")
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
        see(button("녹음"), "대화 화면 도착")
        tap(button("파일 첨부"), "파일 첨부 버튼")
        see(button("첨부 \(name)"), "첨부 표시")
        let message = env("QA_MESSAGE") ?? "시험 페이지에 첨부한 파일을 올려줘"
        send(message)
        see(any(message), "내 말풍선", timeout: 20)
        see(any("작업 진행"), "진행 타임라인 카드", timeout: 120)
        see(any("승인 필요"), "승인 카드", timeout: 240)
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
        see(button("녹음"), "대화 화면 도착")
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

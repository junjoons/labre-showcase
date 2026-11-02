import SwiftUI

// 빈 호스트 앱. UI Test 타깃을 담기 위해서만 존재한다. 실제 대상은 설치된 app.labre.app.
@main
struct QAHostApp: App {
    var body: some Scene {
        WindowGroup { Text("qa-host") }
    }
}

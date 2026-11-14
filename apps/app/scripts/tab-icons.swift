// 탭 바 아이콘 PNG를 SF Symbols에서 만든다(D-159). 시스템 탭 바는 SF Symbol 크기를 고정해 줄일 수 없어서,
// 같은 기호를 원하는 크기로 그린 템플릿 PNG(@2x·@3x)를 쓴다. 색은 탭 바가 칠한다(renderingMode template).
// 사용: swift apps/app/scripts/tab-icons.swift <출력 폴더> <pointSize> [weight: regular|medium|semibold]
// 출력 이름: <기호 이름의 . 을 - 로>@2x.png, @3x.png. 그린 글리프의 높이(pt)를 한 줄씩 찍는다.
import AppKit

let args = CommandLine.arguments
guard args.count >= 3, let size = Double(args[2]) else {
  print("usage: tab-icons.swift <outDir> <pointSize> [weight]")
  exit(2)
}
let out = URL(fileURLWithPath: args[1])
let weights: [String: NSFont.Weight] = ["regular": .regular, "medium": .medium, "semibold": .semibold]
let weight = weights[args.count > 3 ? args[3] : "regular"] ?? .regular
try? FileManager.default.createDirectory(at: out, withIntermediateDirectories: true)

let symbols = [
  "bubble.left.and.bubble.right", "bubble.left.and.bubble.right.fill", "calendar", "mic", "mic.fill",
  "gearshape", "gearshape.fill",
]
let config = NSImage.SymbolConfiguration(pointSize: size, weight: weight, scale: .medium)

for name in symbols {
  guard let base = NSImage(systemSymbolName: name, accessibilityDescription: nil),
    let img = base.withSymbolConfiguration(config)
  else {
    print("missing \(name)")
    continue
  }
  // 캔버스는 정수 pt로 올림하고 글리프를 가운데에 둔다.
  let wPt = ceil(img.size.width), hPt = ceil(img.size.height)
  for scale in [2, 3] {
    let pw = Int(wPt) * scale, ph = Int(hPt) * scale
    guard
      let rep = NSBitmapImageRep(
        bitmapDataPlanes: nil, pixelsWide: pw, pixelsHigh: ph, bitsPerSample: 8, samplesPerPixel: 4,
        hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)
    else { continue }
    rep.size = NSSize(width: wPt, height: hPt)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    let rect = NSRect(
      x: (wPt - img.size.width) / 2, y: (hPt - img.size.height) / 2, width: img.size.width,
      height: img.size.height)
    img.draw(in: rect)
    // 검정 템플릿: 그린 모양 위에 검정을 sourceAtop으로 덮는다.
    NSColor.black.set()
    rect.fill(using: .sourceAtop)
    NSGraphicsContext.restoreGraphicsState()
    let file = out.appendingPathComponent("\(name.replacingOccurrences(of: ".", with: "-"))@\(scale)x.png")
    try? rep.representation(using: .png, properties: [:])?.write(to: file)
    if scale == 3 {
      // 잉크 상자(알파 > 0) 높이·너비를 pt로.
      var minY = ph, maxY = -1, minX = pw, maxX = -1
      for y in 0..<ph {
        for x in 0..<pw where (rep.colorAt(x: x, y: y)?.alphaComponent ?? 0) > 0.1 {
          minY = min(minY, y); maxY = max(maxY, y); minX = min(minX, x); maxX = max(maxX, x)
        }
      }
      print(
        String(
          format: "%@ canvas %.0fx%.0fpt ink %.1fx%.1fpt", name, wPt, hPt, Double(maxX - minX + 1) / 3,
          Double(maxY - minY + 1) / 3))
    }
  }
}

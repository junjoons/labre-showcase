// 스크린샷 PNG에서 정렬을 픽셀로 잰다(D-159). 좌표는 원본 픽셀, 결과는 px와 pt(÷scale) 둘 다.
// 사용:
//   measure <png> bbox x0 y0 x1 y1 <thr> [refHex]   영역 안에서 기준색과 thr 넘게 다른 픽셀의 상자(기준색 없으면 영역 왼쪽 위 픽셀)
//   measure <png> row y <thr>                        y줄에서 왼쪽·오른쪽 끝 색과 처음 달라지는 x(좌우 여백)
//   measure <png> col x y0 y1 <thr>                  x열에서 y0 색과 달라지는 처음·마지막 y
//   measure <png> runs x y0 y1 <thr>                 x열에서 y0 색과 다른 구간들(위·아래 경계 여러 개)
// 환경변수 SCALE(기본 3).
import AppKit
import Foundation

let a = CommandLine.arguments
guard a.count >= 3, let img = NSImage(contentsOfFile: a[1]),
  let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil)
else {
  print("usage: measure <png> bbox|row|col|runs ...")
  exit(2)
}
let scale = Double(ProcessInfo.processInfo.environment["SCALE"] ?? "3") ?? 3
let w = cg.width, h = cg.height
var buf = [UInt8](repeating: 0, count: w * h * 4)
let ctx = CGContext(
  data: &buf, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
  space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
ctx.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))

func px(_ x: Int, _ y: Int) -> (Int, Int, Int) {
  let i = (y * w + x) * 4
  return (Int(buf[i]), Int(buf[i + 1]), Int(buf[i + 2]))
}
func dist(_ p: (Int, Int, Int), _ q: (Int, Int, Int)) -> Int {
  max(abs(p.0 - q.0), abs(p.1 - q.1), abs(p.2 - q.2))
}
func hex(_ s: String) -> (Int, Int, Int) {
  let v = Int(s.replacingOccurrences(of: "#", with: ""), radix: 16) ?? 0
  return ((v >> 16) & 255, (v >> 8) & 255, v & 255)
}
func pt(_ v: Int) -> String { String(format: "%.1f", Double(v) / scale) }
let n = a.dropFirst(3).map { Int($0) ?? 0 }

switch a[2] {
case "bbox":
  let (x0, y0, x1, y1, thr) = (n[0], n[1], n[2], n[3], n[4])
  let ref = a.count > 8 ? hex(a[8]) : px(x0, y0)
  var mnx = Int.max, mny = Int.max, mxx = -1, mxy = -1
  for y in y0...y1 {
    for x in x0...x1 where dist(px(x, y), ref) > thr {
      mnx = min(mnx, x); mxx = max(mxx, x); mny = min(mny, y); mxy = max(mxy, y)
    }
  }
  if mxx < 0 { print("bbox none"); break }
  let cx = Double(mnx + mxx) / 2, cy = Double(mny + mxy) / 2
  print(
    "bbox x \(mnx)-\(mxx) y \(mny)-\(mxy) px | pt x \(pt(mnx))-\(pt(mxx)) y \(pt(mny))-\(pt(mxy)) center \(String(format: "%.1f,%.1f", cx / scale, cy / scale)) | screenW \(pt(w))"
  )
case "row":
  let (y, thr) = (n[0], n[1])
  let l0 = px(0, y), r0 = px(w - 1, y)
  var l = 0
  while l < w && dist(px(l, y), l0) <= thr { l += 1 }
  var r = w - 1
  while r >= 0 && dist(px(r, y), r0) <= thr { r -= 1 }
  print("row y=\(y) left \(l)px(\(pt(l))pt) right \(w - 1 - r)px(\(pt(w - 1 - r))pt) diff \(pt(abs(l - (w - 1 - r))))pt")
case "col":
  let (x, y0, y1, thr) = (n[0], n[1], n[2], n[3])
  let ref = px(x, y0)
  var t = y0
  while t <= y1 && dist(px(x, t), ref) <= thr { t += 1 }
  var b = y1
  while b >= y0 && dist(px(x, b), ref) <= thr { b -= 1 }
  print("col x=\(x) top \(t)px(\(pt(t))) bottom \(b)px(\(pt(b))) center \(String(format: "%.1f", Double(t + b) / 2 / scale))pt height \(pt(b - t + 1))pt")
case "runs":
  let (x, y0, y1, thr) = (n[0], n[1], n[2], n[3])
  let ref = px(x, y0)
  var out: [String] = []
  var start = -1
  for y in y0...y1 {
    let on = dist(px(x, y), ref) > thr
    if on && start < 0 { start = y }
    if !on && start >= 0 { out.append("\(pt(start))-\(pt(y - 1))"); start = -1 }
  }
  if start >= 0 { out.append("\(pt(start))-\(pt(y1))") }
  print("runs x=\(x): " + out.joined(separator: " "))
default:
  print("unknown mode")
}

// 사용: ocr 이미지.png ...  -> .qa/ax/<이미지 이름>.txt (NN-슬러그.png -> NN-슬러그.txt). Vision ko-KR/en-US.
import Foundation
import Vision

let root = FileManager.default.currentDirectoryPath
let outDir = ProcessInfo.processInfo.environment["QA_AX"] ?? root + "/.qa/ax"
try? FileManager.default.createDirectory(atPath: outDir, withIntermediateDirectories: true)
for path in CommandLine.arguments.dropFirst() {
  let name = (path as NSString).lastPathComponent
  let base = (name as NSString).deletingPathExtension
  let key = base
  let req = VNRecognizeTextRequest()
  req.recognitionLanguages = ["ko-KR", "en-US"]
  req.recognitionLevel = .accurate
  let handler = VNImageRequestHandler(url: URL(fileURLWithPath: path))
  var text = ""
  if (try? handler.perform([req])) != nil {
    text = (req.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n")
  }
  try? text.write(toFile: outDir + "/" + key + ".txt", atomically: true, encoding: .utf8)
}

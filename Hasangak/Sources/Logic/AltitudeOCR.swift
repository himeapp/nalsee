import Foundation

struct OcrResult {
    enum Confidence: String { case high, medium, low }
    var altitude: Int?
    var raw: String
    var confidence: Confidence
    var reasons: [String]
}

/// 표지판 OCR 텍스트에서 해발 고도를 추출. Vision 인식 결과 문자열에 적용.
enum AltitudeOCR {
    private static let rangeMin = 50
    private static let rangeMax = 2200

    private static func inRange(_ n: Int) -> Bool { n >= rangeMin && n <= rangeMax }

    static func extractAltitude(_ text: String) -> OcrResult {
        let normalized = text.replacingOccurrences(of: "\\s+", with: " ", options: .regularExpression)
            .trimmingCharacters(in: .whitespacesAndNewlines)

        // "해발/고도/elev/altitude" 키워드 + 숫자
        if let m = firstMatch(in: normalized,
                              pattern: "(?:해발|고도|elev[a-z.]*|altitude)[\\s.:]*([0-9]{2,4})\\s*m?",
                              options: [.caseInsensitive]),
           let n = Int(m.group1), inRange(n) {
            return OcrResult(altitude: n, raw: m.full, confidence: .high,
                             reasons: ["\"해발/고도/elev\" 키워드 매칭"])
        }

        // "<숫자>m" 패턴 후보 수집
        var candidates: [Int] = []
        for m in allMatches(in: normalized, pattern: "([0-9]{2,4})\\s*m", options: [.caseInsensitive]) {
            if let n = Int(m.group1), inRange(n) { candidates.append(n) }
        }

        if candidates.count == 1 {
            return OcrResult(altitude: candidates[0], raw: String(candidates[0]),
                             confidence: .medium, reasons: ["단일 m 단위 숫자 발견"])
        }
        if candidates.count > 1 {
            let top = candidates.max()!
            return OcrResult(altitude: top, raw: String(top), confidence: .low,
                             reasons: ["여러 후보 — 가장 큰 값 선택",
                                       "후보: \(candidates.map(String.init).joined(separator: ", "))"])
        }
        return OcrResult(altitude: nil, raw: "", confidence: .low, reasons: ["고도 후보 없음 — 수동 입력 필요"])
    }

    static let sampleTexts = [
        "해발 850m", "현재위치 1280m 정상", "대청봉 1708m 안내",
        "Elev. 1240 m", "고도: 633", "거리 200m 시간 30분",
    ]

    // MARK: regex helpers

    private struct Match { var full: String; var group1: String }

    private static func firstMatch(in text: String, pattern: String,
                                   options: NSRegularExpression.Options) -> Match? {
        allMatches(in: text, pattern: pattern, options: options).first
    }

    private static func allMatches(in text: String, pattern: String,
                                   options: NSRegularExpression.Options) -> [Match] {
        guard let re = try? NSRegularExpression(pattern: pattern, options: options) else { return [] }
        let ns = text as NSString
        return re.matches(in: text, range: NSRange(location: 0, length: ns.length)).compactMap { m in
            guard m.numberOfRanges >= 2 else { return nil }
            return Match(full: ns.substring(with: m.range),
                         group1: ns.substring(with: m.range(at: 1)))
        }
    }
}

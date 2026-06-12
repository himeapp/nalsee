import Foundation

struct SafetyAdvice {
    var primary: String
    var detail: String
}

enum HikeMode: String, Codable {
    case day, through
}

enum Guides {
    static func safetyAdvice(level: StatusLevel, mode: HikeMode) -> SafetyAdvice {
        if mode == .day {
            switch level {
            case .good: return SafetyAdvice(primary: "계획대로 진행", detail: "날씨 안정 · 정상 도전 가능")
            case .caution: return SafetyAdvice(primary: "능선·정상부 빠르게", detail: "노출 구간 단축, 하산 경로 미리 점검")
            case .danger: return SafetyAdvice(primary: "즉시 하산", detail: "능선·정상 회피, 저지대 안전점으로")
            }
        }
        switch level {
        case .good: return SafetyAdvice(primary: "스테이지 진행", detail: "다음 대피소까지 페이스 유지")
        case .caution: return SafetyAdvice(primary: "도착 앞당기기", detail: "대피소 도착 시 기상 재평가")
        case .danger: return SafetyAdvice(primary: "안전점 대기", detail: "무리한 진행 금지, 현 위치에서 머무르기")
        }
    }

    static func activityGuide(altitude: Double) -> [String] {
        var tips: [String] = []
        if altitude > 1500 { tips.append("고도 1500m+ : 체온 유지에 신경 쓰세요") }
        if altitude > 2000 { tips.append("고산 환경: 천천히 호흡, 수분 섭취") }
        return tips
    }
}

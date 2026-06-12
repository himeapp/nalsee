import Foundation

struct PressureSample: Codable, Equatable {
    var pressure: Double
    var timestamp: Double  // epoch milliseconds (RN parity)
}

enum Trend: String {
    case risingFast, rising, steady, falling, fallingFast
}

struct Forecast {
    var trend: Trend
    var delta3h: Double?
    var level: StatusLevel
    var headline: String
    var detail: String
    var hoursToRain: Double?
}

enum Zambretti {
    static let thresholdFast = 3.0
    static let thresholdSlow = 1.5

    static func classifyTrend(_ delta3h: Double?) -> Trend {
        guard let d = delta3h else { return .steady }
        if d >= thresholdFast { return .risingFast }
        if d >= thresholdSlow { return .rising }
        if d <= -thresholdFast { return .fallingFast }
        if d <= -thresholdSlow { return .falling }
        return .steady
    }

    /// 최근 샘플과 3시간 전 샘플의 기압 차. 데이터가 부족하면 외삽하거나 nil.
    static func delta3Hours(_ samples: [PressureSample], now: Double = Date.nowMs) -> Double? {
        guard samples.count >= 2 else { return nil }
        let threeHoursAgo = now - 3 * 60 * 60 * 1000
        let recent = samples[samples.count - 1]
        var oldest: PressureSample?
        for s in samples {
            if s.timestamp <= threeHoursAgo { oldest = s } else { break }
        }
        guard let old = oldest else {
            let first = samples[0]
            let span = (recent.timestamp - first.timestamp) / (60 * 60 * 1000)
            if span < 0.25 { return nil }
            return ((recent.pressure - first.pressure) / span) * 3
        }
        return recent.pressure - old.pressure
    }

    static func forecast(_ samples: [PressureSample], now: Double = Date.nowMs) -> Forecast {
        let delta = delta3Hours(samples, now: now)
        let trend = classifyTrend(delta)
        let deltaStr = delta.map { String(format: "%.1f", $0) } ?? "--"

        switch trend {
        case .risingFast:
            return Forecast(trend: trend, delta3h: delta, level: .good,
                            headline: "날씨 호전", detail: "기압 급상승 · 맑음 지속 예상", hoursToRain: nil)
        case .rising:
            return Forecast(trend: trend, delta3h: delta, level: .good,
                            headline: "안정", detail: "기압 상승 · 강수 가능성 낮음", hoursToRain: nil)
        case .steady:
            return Forecast(trend: trend, delta3h: delta, level: .good,
                            headline: "양호", detail: "기압 안정 · 강수 신호 없음", hoursToRain: nil)
        case .falling:
            return Forecast(trend: trend, delta3h: delta, level: .caution,
                            headline: "주의", detail: "기압 \(deltaStr)hPa 하강 · 6~12시간 내 변화 가능", hoursToRain: 8)
        case .fallingFast:
            return Forecast(trend: trend, delta3h: delta, level: .danger,
                            headline: "강수 임박", detail: "기압 \(deltaStr)hPa 급강하 · 1~3시간 내 비 가능", hoursToRain: 2)
        }
    }

    static func classicalZambretti(pressure: Double, trend: Trend, isSummer: Bool = true) -> String {
        var z: Int
        if trend == .rising || trend == .risingFast {
            z = Int((130 - pressure / 81).rounded())
        } else if trend == .falling || trend == .fallingFast {
            z = Int((179 - (2 * pressure) / 129).rounded())
        } else {
            z = Int((147 - (5 * pressure) / 376).rounded())
        }
        z = max(0, min(31, z))

        let codes = [
            "쾌청 안정", "맑음", "맑음, 후 변화 예상", "맑음, 점차 더워짐", "맑음, 따뜻해짐",
            "맑고 안정", "맑음, 강수 가능", "맑음 후 비", "대체로 맑음", "맑음, 바람 강해짐",
            "맑음 또는 흐림", "구름 많음", "구름 점차 많아짐", "구름, 강수 가능", "구름, 흐려짐",
            "구름, 안정", "구름, 점차 호전", "구름, 따뜻해짐", "주기적 강수", "강수 곧 시작",
            "비 또는 눈, 후 호전", "비 또는 눈, 강해짐", "비 또는 눈", "강수, 강풍", "강수, 강풍 후 호전",
            "강수, 거센 강풍", "폭풍, 후 호전", "폭풍, 강수", "폭풍, 강풍", "폭풍, 거센 비", "폭풍", "폭풍",
        ]
        return codes[z]
    }
}

extension Date {
    /// epoch milliseconds, RN `Date.now()` 패리티.
    static var nowMs: Double { Date().timeIntervalSince1970 * 1000 }
}

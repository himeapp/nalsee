import Foundation

struct Checkpoint: Codable, Equatable {
    var altitude: Double
    var timestamp: Double  // epoch ms
    var label: String?
}

/// Naismith/Munter 기반 하산 시간 추정 + 사용자 페이스 학습.
enum Naismith {
    static let kmPerHour = 5.0
    static let mPerHourAscent = 600.0
    static let descentRatio = 0.65
    static let safetyBufferMin = 20.0

    static func ascentTime(distanceKm: Double, altitudeGainM: Double) -> Double {
        let distanceHours = distanceKm / kmPerHour
        let ascentHours = max(0, altitudeGainM) / mPerHourAscent
        return (distanceHours + ascentHours) * 60 * 60 * 1000
    }

    static func descentTime(distanceKm: Double, altitudeDropM: Double) -> Double {
        ascentTime(distanceKm: distanceKm, altitudeGainM: altitudeDropM) * descentRatio
    }

    enum PaceConfidence: String { case none, low, medium, high }

    static func userPace(_ checkpoints: [Checkpoint]) -> (metersPerMinute: Double?, confidence: PaceConfidence) {
        guard checkpoints.count >= 2 else { return (nil, .none) }
        var totalAltDelta = 0.0
        var totalTimeMs = 0.0
        for i in 1..<checkpoints.count {
            let prev = checkpoints[i - 1]
            let cur = checkpoints[i]
            let timeDelta = cur.timestamp - prev.timestamp
            if timeDelta <= 0 { continue }
            totalAltDelta += abs(cur.altitude - prev.altitude)
            totalTimeMs += timeDelta
        }
        if totalTimeMs == 0 { return (nil, .none) }
        let mpm = totalAltDelta / (totalTimeMs / 60000)
        let confidence: PaceConfidence = checkpoints.count >= 5 ? .high : checkpoints.count >= 3 ? .medium : .low
        return (mpm, confidence)
    }

    static func estimateDescent(currentAltitude: Double, trailheadAltitude: Double,
                                checkpoints: [Checkpoint]) -> (ms: Double, source: String) {
        let drop = currentAltitude - trailheadAltitude
        if drop <= 0 { return (0, "naismith") }
        let pace = userPace(checkpoints)
        if let mpm = pace.metersPerMinute, pace.confidence != .none, pace.confidence != .low {
            let descentMpm = mpm * 1.2
            return (drop / descentMpm * 60 * 1000, "pace")
        }
        let estimatedDistanceKm = drop / 200
        return (descentTime(distanceKm: estimatedDistanceKm, altitudeDropM: drop), "naismith")
    }

    static func recommendedDescentStart(sunset: Date, currentAltitude: Double,
                                        trailheadAltitude: Double, checkpoints: [Checkpoint]) -> Date {
        let est = estimateDescent(currentAltitude: currentAltitude,
                                  trailheadAltitude: trailheadAltitude, checkpoints: checkpoints)
        let bufferMs = safetyBufferMin * 60 * 1000
        return Date(timeIntervalSince1970: sunset.timeIntervalSince1970 - (est.ms + bufferMs) / 1000)
    }
}

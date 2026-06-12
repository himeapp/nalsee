import Foundation

/// 산행 상태 로컬 영속화 (UserDefaults JSON, 24시간 자동 만료).
struct PersistedState: Codable {
    var mode: HikeMode?
    var startedAt: Double?
    var trailheadAltitude: Double?
    var trailheadName: String?
    var currentAltitude: Double?
    var checkpoints: [Checkpoint]
    var location: GeoLocation
    var pressureSamples: [PressureSample]
    var lastPressureAtCalibration: Double?
    var savedAt: Double
}

enum Persistence {
    private static let key = "trailkeeper:state:v1"

    static func load() -> PersistedState? {
        guard let data = UserDefaults.standard.data(forKey: key),
              let parsed = try? JSONDecoder().decode(PersistedState.self, from: data) else {
            return nil
        }
        let ageHours = (Date.nowMs - parsed.savedAt) / 3_600_000
        if ageHours > 24 { return nil }
        return parsed
    }

    static func save(_ state: PersistedState) {
        var payload = state
        payload.savedAt = Date.nowMs
        if let data = try? JSONEncoder().encode(payload) {
            UserDefaults.standard.set(data, forKey: key)
        }
    }

    static func clear() {
        UserDefaults.standard.removeObject(forKey: key)
    }
}

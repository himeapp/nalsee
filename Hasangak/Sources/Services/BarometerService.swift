import Foundation
import CoreMotion

enum BarometerStatus: String {
    case unknown, available, unavailable, mocked
}

/// CMAltimeter 기반 실기기 기압계. 시뮬레이터에서는 드리프트 모의 데이터.
/// expo-sensors 훅과 동일하게 15초 스로틀로 최대 96개 샘플 누적.
final class BarometerService {
    private let altimeter = CMAltimeter()
    private let maxSamples = 96
    private var samples: [PressureSample] = []
    private var lastStoreMs: Double = 0
    private var mockTimer: Timer?
    private var mockBase = 1013.0
    private var mockStart = Date.nowMs

    private(set) var status: BarometerStatus = .unknown
    private(set) var latestPressure: Double?

    /// (현재 기압 hPa, 누적 샘플, 상태) 콜백.
    var onUpdate: ((Double, [PressureSample], BarometerStatus) -> Void)?

    init(seed: [PressureSample]) {
        samples = seed
    }

    func start() {
        if CMAltimeter.isRelativeAltitudeAvailable() {
            status = .available
            altimeter.startRelativeAltitudeUpdates(to: .main) { [weak self] data, _ in
                guard let self, let data else { return }
                let hPa = data.pressure.doubleValue * 10  // kPa → hPa
                if hPa > 800 && hPa < 1100 {
                    self.ingest(hPa)
                }
            }
        } else {
            status = .mocked
            startMock()
        }
    }

    func stop() {
        altimeter.stopRelativeAltitudeUpdates()
        mockTimer?.invalidate()
        mockTimer = nil
    }

    private func startMock() {
        mockStart = Date.nowMs
        let tick: () -> Void = { [weak self] in
            guard let self else { return }
            let elapsedH = (Date.nowMs - self.mockStart) / 3_600_000
            let noise = (Double.random(in: 0...1) - 0.5) * 0.4
            self.ingest(self.mockBase - 0.4 * elapsedH + noise)
        }
        tick()
        mockTimer = Timer.scheduledTimer(withTimeInterval: 4, repeats: true) { _ in tick() }
    }

    private func ingest(_ p: Double) {
        latestPressure = p
        let now = Date.nowMs
        if now - lastStoreMs >= 15000 {
            lastStoreMs = now
            samples.append(PressureSample(pressure: p, timestamp: now))
            if samples.count > maxSamples { samples.removeFirst() }
        }
        onUpdate?(p, samples, status)
    }

    /// 6시간치 모의 이력 시드 (실데이터 누적 전 그래프용).
    static func seedMockHistory(now: Double = Date.nowMs) -> [PressureSample] {
        var out: [PressureSample] = []
        let hoursBack = 6.0
        let interval = 15.0 * 60 * 1000
        var i = (hoursBack * 60 * 60 * 1000) / interval
        while i >= 0 {
            let t = now - i * interval
            let elapsedH = i * (interval / 3_600_000)
            let p = 1013.0 - 0.4 * (hoursBack - elapsedH) + (Double.random(in: 0...1) - 0.5) * 0.3
            out.append(PressureSample(pressure: p, timestamp: t))
            i -= 1
        }
        return out
    }
}

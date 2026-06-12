import Foundation
import Combine

/// 앱 전역 상태 (store.tsx 포팅). 기압계 통합, 영속화, 일출/일몰 계산.
@MainActor
final class AppStore: ObservableObject {
    @Published var mode: HikeMode?
    @Published var startedAt: Double?
    @Published var trailheadAltitude: Double?
    @Published var trailheadName: String?
    @Published var currentAltitude: Double?
    @Published var checkpoints: [Checkpoint] = []
    @Published var location: GeoLocation = Astronomy.defaultLocation
    @Published var livePressure: Double?
    @Published var pressureSamples: [PressureSample]
    @Published var barometerStatus: BarometerStatus = .unknown
    @Published var lastPressureAtCalibration: Double?
    @Published var hydrated = false

    /// 타이머로 갱신되는 현재 시각 — 카운트다운/야간모드 반응성용.
    @Published var now: Date = Date()

    private let barometer: BarometerService
    private var clockTimer: Timer?
    private var saveWorkItem: DispatchWorkItem?

    init() {
        let seed = BarometerService.seedMockHistory()
        pressureSamples = seed
        barometer = BarometerService(seed: seed)
        barometer.onUpdate = { [weak self] pressure, samples, status in
            Task { @MainActor in self?.updatePressure(pressure: pressure, samples: samples, status: status) }
        }
    }

    func bootstrap() {
        hydrate(Persistence.load())
        barometer.start()
        clockTimer = Timer.scheduledTimer(withTimeInterval: 30, repeats: true) { [weak self] _ in
            Task { @MainActor in self?.now = Date() }
        }
    }

    // MARK: 파생 값

    var sun: SunInfo {
        Astronomy.sunInfo(date: now, lat: location.lat, lon: location.lon)
    }

    var isNight: Bool {
        let t = now.timeIntervalSince1970
        return t > sun.dusk.timeIntervalSince1970 || t < sun.dawn.timeIntervalSince1970
    }

    var hasActiveHike: Bool {
        mode != nil && !checkpoints.isEmpty
    }

    // MARK: 액션

    func setMode(_ mode: HikeMode) {
        self.mode = mode
        startedAt = Date.nowMs
        scheduleSave()
    }

    func calibrate(altitude: Double, pressure: Double?, label: String?) {
        let cp = Checkpoint(altitude: altitude, timestamp: Date.nowMs, label: label)
        let isFirst = checkpoints.isEmpty
        if isFirst {
            trailheadAltitude = altitude
            trailheadName = label
        }
        currentAltitude = altitude
        checkpoints.append(cp)
        lastPressureAtCalibration = pressure
        scheduleSave()
    }

    func updatePressure(pressure: Double, samples: [PressureSample], status: BarometerStatus) {
        livePressure = pressure
        if !samples.isEmpty { pressureSamples = samples }
        barometerStatus = status

        // 보정 이후 기압 변화로 현재 고도 추정 (dh = -dp * 8.4)
        if let lastP = lastPressureAtCalibration, currentAltitude != nil {
            let dp = pressure - lastP
            let dh = -dp * 8.4
            let cpAlt = checkpoints.last?.altitude ?? currentAltitude ?? 0
            currentAltitude = cpAlt + dh
        }
        scheduleSave()
    }

    func hydrate(_ data: PersistedState?) {
        guard let d = data else { hydrated = true; return }
        mode = d.mode
        startedAt = d.startedAt
        trailheadAltitude = d.trailheadAltitude
        trailheadName = d.trailheadName
        currentAltitude = d.currentAltitude
        checkpoints = d.checkpoints
        location = d.location
        if !d.pressureSamples.isEmpty { pressureSamples = d.pressureSamples }
        lastPressureAtCalibration = d.lastPressureAtCalibration
        hydrated = true
    }

    func reset() {
        Persistence.clear()
        mode = nil
        startedAt = nil
        trailheadAltitude = nil
        trailheadName = nil
        currentAltitude = nil
        checkpoints = []
        location = Astronomy.defaultLocation
        livePressure = nil
        pressureSamples = BarometerService.seedMockHistory()
        lastPressureAtCalibration = nil
        hydrated = true
    }

    // MARK: 영속화 (2초 디바운스)

    private func scheduleSave() {
        guard hydrated else { return }
        saveWorkItem?.cancel()
        let work = DispatchWorkItem { [weak self] in
            Task { @MainActor in self?.persistNow() }
        }
        saveWorkItem = work
        DispatchQueue.main.asyncAfter(deadline: .now() + 2, execute: work)
    }

    private func persistNow() {
        Persistence.save(PersistedState(
            mode: mode, startedAt: startedAt,
            trailheadAltitude: trailheadAltitude, trailheadName: trailheadName,
            currentAltitude: currentAltitude, checkpoints: checkpoints,
            location: location, pressureSamples: pressureSamples,
            lastPressureAtCalibration: lastPressureAtCalibration, savedAt: Date.nowMs))
    }
}

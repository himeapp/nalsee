import SwiftUI

enum Route: Hashable {
    case calibrate
    case camera
    case confirmOcr
    case manualAltitude(initial: Int?)
    case voiceCorrect(altitude: Int)
    case emergency
    case settings
}

/// OCR 결과 + 촬영 이미지 전달용 (Route에 싣기 어려운 값).
struct PendingOcr {
    var result: OcrResult
    var image: UIImage?
}

@MainActor
final class Router: ObservableObject {
    @Published var path: [Route] = []
    var pendingOcr: PendingOcr?

    func push(_ route: Route) { path.append(route) }

    /// 스택 최상단을 교체 (expo-router의 replace 대응).
    func replaceTop(_ route: Route) {
        if !path.isEmpty { path.removeLast() }
        path.append(route)
    }

    /// 루트로 복귀 — 루트 뷰가 상태에 따라 ModeSelect/Main을 결정.
    func popToRoot() { path.removeAll() }

    func back() { if !path.isEmpty { path.removeLast() } }
}

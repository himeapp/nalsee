import SwiftUI

/// 루트 — 진행 중 산행이 있으면 Main, 없으면 모드 선택. 스택은 라우터가 관리.
struct RootView: View {
    @EnvironmentObject var store: AppStore
    @EnvironmentObject var router: Router

    var body: some View {
        NavigationStack(path: $router.path) {
            Group {
                if store.hasActiveHike {
                    MainView()
                } else {
                    ModeSelectView()
                }
            }
            .navigationDestination(for: Route.self) { route in
                switch route {
                case .calibrate: CalibrateView()
                case .camera: CameraScreen()
                case .confirmOcr: ConfirmOcrView()
                case .manualAltitude(let initial): ManualAltitudeView(initial: initial)
                case .voiceCorrect(let altitude): VoiceCorrectView(altitude: altitude)
                case .emergency: EmergencyView()
                case .settings: SettingsView()
                }
            }
        }
    }
}

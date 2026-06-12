import SwiftUI

struct SettingsView: View {
    @EnvironmentObject var store: AppStore
    @EnvironmentObject var router: Router
    @State private var showResetAlert = false

    var body: some View {
        ScreenContainer(variant: .light) {
            Text("설정").font(.signpost(11)).tracking(1.5)
                .foregroundColor(Palette.orange).padding(.bottom, Spacing.md)

            section("현재 산행") {
                row("모드", modeLabel)
                row("시작점", store.trailheadName ?? "-")
                row("시작 고도", store.trailheadAltitude.map { "\(Int($0)) m" } ?? "-")
                row("체크포인트", "\(store.checkpoints.count)개")
            }
            section("기압계") {
                row("상태", statusLabel)
                row("현재 기압", store.livePressure.map { String(format: "%.1f hPa", $0) } ?? "-")
                row("이력 샘플", "\(store.pressureSamples.count)개")
            }
            section("위치") {
                row("기준", store.location.name)
                row("좌표", String(format: "%.3f, %.3f", store.location.lat, store.location.lon))
            }

            Spacer()
            AppButton(label: "현재 산행 초기화", variant: .outline) { showResetAlert = true }
            Spacer().frame(height: Spacing.sm)
            AppButton(label: "메인으로", variant: .primary) { router.back() }
        }
        .alert("산행 초기화", isPresented: $showResetAlert) {
            Button("취소", role: .cancel) {}
            Button("초기화", role: .destructive) {
                store.reset()
                router.popToRoot()
            }
        } message: {
            Text("현재 산행 데이터(체크포인트·기압 이력)를 모두 지웁니다. 진행하시겠습니까?")
        }
    }

    private var modeLabel: String {
        switch store.mode {
        case .through: return "종주"
        case .day: return "당일"
        case .none: return "미설정"
        }
    }

    private var statusLabel: String {
        switch store.barometerStatus {
        case .available: return "실기기 센서 동작 중"
        case .mocked: return "시뮬레이션 데이터 (시뮬레이터)"
        case .unavailable: return "사용 불가"
        case .unknown: return "확인 중"
        }
    }

    @ViewBuilder
    private func section<C: View>(_ title: String, @ViewBuilder content: () -> C) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(title).font(.signpost(11)).tracking(1.5)
                .foregroundColor(Palette.gray500).padding(.bottom, Spacing.sm)
            content()
        }
        .padding(.vertical, Spacing.sm)
        .overlay(alignment: .bottom) { Rectangle().fill(Palette.black).frame(height: 2) }
        .padding(.bottom, Spacing.sm)
    }

    private func row(_ label: String, _ value: String) -> some View {
        HStack {
            Text(label).font(.signpost(15, weight: .bold)).foregroundColor(Palette.gray500)
            Spacer()
            Text(value).font(.signpost(16, weight: .black)).foregroundColor(Palette.black)
        }
        .padding(.vertical, 8)
    }
}

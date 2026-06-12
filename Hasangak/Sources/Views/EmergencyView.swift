import SwiftUI
import UIKit

struct EmergencyView: View {
    @EnvironmentObject var store: AppStore
    @EnvironmentObject var router: Router
    @State private var battery: Float = -1

    private var now: Date { store.now }

    var body: some View {
        ScreenContainer(variant: .dark) {
            Text("⚠ 응급 정보").font(.signpost(11)).tracking(1.5)
                .foregroundColor(Palette.orange).padding(.bottom, Spacing.lg)

            let cells = buildCells()
            LazyVGrid(columns: [GridItem(.flexible(), alignment: .leading),
                                GridItem(.flexible(), alignment: .leading)],
                      alignment: .leading, spacing: 0) {
                ForEach(cells.indices, id: \.self) { i in
                    VStack(alignment: .leading, spacing: 6) {
                        cells[i].value
                        Text(cells[i].label).font(.signpost(10, weight: .bold)).tracking(1.5)
                            .foregroundColor(Palette.gray400)
                    }
                    .padding(.vertical, 14).padding(.trailing, 12)
                }
            }

            Spacer()
            AppButton(label: "메인으로", variant: .invert) { router.popToRoot() }
        }
        .onAppear {
            UIDevice.current.isBatteryMonitoringEnabled = true
            battery = UIDevice.current.batteryLevel
        }
    }

    private struct Cell { var value: AnyView; var label: String }

    private func buildCells() -> [Cell] {
        let altitude = Int((store.currentAltitude ?? store.trailheadAltitude ?? 0).rounded())
        let lastCp = store.checkpoints.last
        let delta = Zambretti.delta3Hours(store.pressureSamples, now: now.timeIntervalSince1970 * 1000)
        let lastPressure = store.livePressure ?? store.pressureSamples.last?.pressure
        let batteryPct = battery >= 0 ? "\(Int((battery * 100).rounded()))%" : "--"

        func big(_ s: String, highlight: Bool = false) -> AnyView {
            AnyView(Text(s).font(.signpost(28, weight: .black))
                .foregroundColor(highlight ? Palette.orange : Palette.white))
        }
        func small(_ s: String) -> AnyView {
            AnyView(Text(s).font(.signpost(18, weight: .black)).foregroundColor(Palette.white))
        }

        var pressureStr = lastPressure.map { String(format: "%.0f hPa", $0) } ?? "--"
        if let d = delta { pressureStr += "\n\(d >= 0 ? "↑" : "↓") \(String(format: "%.1f", abs(d)))" }

        return [
            Cell(value: AnyView(HStack(alignment: .firstTextBaseline, spacing: 0) {
                Text("\(altitude)").font(.signpost(28, weight: .black))
                Text(" m").font(.signpost(14, weight: .bold))
            }.foregroundColor(Palette.orange)), label: "현재 고도"),
            Cell(value: big(TimeFormat.clock(now)), label: "현재 시각"),
            Cell(value: small(lastCp?.label ?? "시작점"), label: "마지막 위치"),
            Cell(value: big(lastCp.map { TimeFormat.clock(Date(timeIntervalSince1970: $0.timestamp / 1000)) } ?? "--:--"), label: "확인 시각"),
            Cell(value: big(batteryPct), label: "배터리"),
            Cell(value: big(store.startedAt.map { TimeFormat.clock(Date(timeIntervalSince1970: $0 / 1000)) } ?? "--:--"), label: "산행 시작"),
            Cell(value: small(pressureStr), label: "기압 / 3h"),
            Cell(value: big(TimeFormat.clock(store.sun.sunset)), label: "일몰"),
        ]
    }
}

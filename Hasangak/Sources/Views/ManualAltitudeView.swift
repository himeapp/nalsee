import SwiftUI

struct ManualAltitudeView: View {
    let initial: Int?
    @EnvironmentObject var store: AppStore
    @EnvironmentObject var router: Router
    @State private var value: Int

    init(initial: Int?) {
        self.initial = initial
        _value = State(initialValue: initial ?? 500)
    }

    var body: some View {
        ScreenContainer(variant: .light) {
            Text("고도 직접 입력")
                .font(.signpost(11)).tracking(1.5)
                .foregroundColor(Palette.orange)
                .padding(.bottom, Spacing.sm)

            Spacer()

            HStack(alignment: .firstTextBaseline, spacing: 0) {
                Text("\(value)")
                    .font(.signpost(110, weight: .black)).tracking(-3)
                Text(" m").font(.signpost(32, weight: .bold))
            }
            .foregroundColor(Palette.black)
            .frame(maxWidth: .infinity)
            .padding(.bottom, Spacing.lg)

            HStack(spacing: 8) {
                stepper("−100", -100); stepper("−10", -10); stepper("−1", -1)
            }
            HStack(spacing: 8) {
                stepper("+1", 1); stepper("+10", 10); stepper("+100", 100)
            }
            .padding(.top, 8)

            Spacer()

            AppButton(label: "확인", variant: .orange) { confirm() }
            Spacer().frame(height: Spacing.sm)
            AppButton(label: "취소", variant: .outline) { router.back() }
        }
    }

    private func stepper(_ label: String, _ delta: Int) -> some View {
        Button {
            Haptics.impact(.light)
            value = max(0, min(3000, value + delta))
        } label: {
            Text(label)
                .font(.signpost(22, weight: .black))
                .foregroundColor(Palette.black)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 22)
                .overlay(Rectangle().strokeBorder(Palette.black, lineWidth: 3))
        }
        .buttonStyle(.plain)
    }

    private func confirm() {
        Haptics.notify(.success)
        store.calibrate(altitude: Double(value), pressure: store.livePressure, label: "수동 입력")
        router.popToRoot()
    }
}

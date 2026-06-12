import SwiftUI

struct ConfirmOcrView: View {
    @EnvironmentObject var store: AppStore
    @EnvironmentObject var router: Router

    private var pending: PendingOcr? { router.pendingOcr }

    private var value: Int { pending?.result.altitude ?? 0 }
    private var failed: Bool { pending?.result.altitude == nil }
    private var raw: String { pending?.result.raw ?? "" }
    private var confLabel: String {
        switch pending?.result.confidence {
        case .high: return "신뢰도 높음"
        case .low: return "신뢰도 낮음 — 확인 필요"
        default: return "신뢰도 보통"
        }
    }

    var body: some View {
        ScreenContainer(variant: .light) {
            Text("인식 결과").font(.signpost(11)).tracking(1.5)
                .foregroundColor(Palette.orange).padding(.bottom, Spacing.sm)

            preview.frame(height: 120)

            VStack(alignment: .leading, spacing: 0) {
                Text("자동 인식").font(.signpost(11)).tracking(1.5).foregroundColor(Palette.gray500)
                if failed {
                    Text("인식 실패").font(.signpost(56, weight: .black)).foregroundColor(Palette.gray500)
                } else {
                    HStack(alignment: .firstTextBaseline, spacing: 0) {
                        Text("\(value)").font(.signpost(96, weight: .black))
                        Text(" m").font(.signpost(28, weight: .bold))
                    }.foregroundColor(Palette.black)
                }
            }.padding(.top, Spacing.md)

            Text("\(raw.isEmpty ? "" : "\"\(raw)\"\n")\(failed ? "직접 입력 또는 음성으로 보정해주세요" : confLabel)")
                .font(.signpost(14)).foregroundColor(Palette.gray500)
                .fixedSize(horizontal: false, vertical: true)
                .padding(.top, Spacing.md)

            Spacer()

            HStack(spacing: 8) {
                AppButton(label: "🎤 수정", variant: .outline) {
                    router.replaceTop(.voiceCorrect(altitude: value))
                }
                AppButton(label: "확인", variant: .orange) { confirm() }
            }
            Button("직접 입력") { router.replaceTop(.manualAltitude(initial: value)) }
                .font(.signpost(14)).foregroundColor(Palette.gray500)
                .underline()
                .frame(maxWidth: .infinity).padding(.vertical, 16)
        }
    }

    @ViewBuilder private var preview: some View {
        if let img = pending?.image {
            Image(uiImage: img).resizable().scaledToFill()
                .frame(maxWidth: .infinity).frame(height: 120).clipped()
                .overlay(Rectangle().strokeBorder(Palette.gray200, lineWidth: 2))
        } else {
            ZStack {
                Palette.gray100
                Text("(미리보기 없음)").font(.signpost(14)).foregroundColor(Palette.gray400)
            }
            .overlay(Rectangle().strokeBorder(Palette.gray200, style: StrokeStyle(lineWidth: 2, dash: [4, 4])))
        }
    }

    private func confirm() {
        store.calibrate(altitude: Double(value), pressure: store.livePressure, label: "표지판 보정")
        router.pendingOcr = nil
        router.popToRoot()
    }
}

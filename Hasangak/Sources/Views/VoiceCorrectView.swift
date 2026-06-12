import SwiftUI

struct VoiceCorrectView: View {
    let altitude: Int
    @EnvironmentObject var store: AppStore
    @EnvironmentObject var router: Router
    @StateObject private var speech = SpeechRecognizer()

    var body: some View {
        ScreenContainer(variant: .dark) {
            Text("음성 수정").font(.signpost(11)).tracking(1.5)
                .foregroundColor(Palette.gray300).padding(.bottom, Spacing.sm)

            VStack(spacing: 24) {
                Spacer()
                micIcon

                Text(title).font(.signpost(24, weight: .heavy)).foregroundColor(Palette.white)

                if speech.phase == .listening { Waveform() }

                if speech.phase == .done {
                    HStack(alignment: .firstTextBaseline, spacing: 0) {
                        Text("\(resultValue)").font(.signpost(84, weight: .black)).tracking(-2)
                        Text(" m").font(.signpost(28, weight: .bold))
                    }.foregroundColor(Palette.white)
                    Text(speech.transcript.isEmpty ? "예: \u{201C}팔백오십삼\u{201D}" : "\u{201C}\(speech.transcript)\u{201D}")
                        .font(.signpost(14)).foregroundColor(Palette.gray400)
                }

                if speech.phase == .idle {
                    Button(action: start) {
                        Text("탭하기").font(.signpost(24, weight: .heavy)).foregroundColor(Palette.orange)
                            .padding(.horizontal, 32).padding(.vertical, 20)
                            .overlay(Rectangle().strokeBorder(Palette.orange, lineWidth: 3))
                    }.buttonStyle(.plain)
                }

                if speech.phase == .denied {
                    Text("음성 인식 권한이 없습니다.\n직접 입력을 사용하세요.")
                        .font(.signpost(14)).foregroundColor(Palette.gray400)
                        .multilineTextAlignment(.center)
                }
                Spacer()
            }
            .frame(maxWidth: .infinity)

            if speech.phase == .done {
                HStack(spacing: 8) {
                    AppButton(label: "🎤 다시", variant: .invert) { start() }
                    AppButton(label: "확인", variant: .orange) { confirm() }
                }
            } else {
                AppButton(label: "취소", variant: .invert) { speech.stop(); router.back() }
            }
        }
    }

    private var title: String {
        switch speech.phase {
        case .idle: return "탭하여 말하기"
        case .listening: return "듣고 있어요"
        case .done: return "이렇게 들었어요"
        case .denied: return "권한 필요"
        }
    }

    private var resultValue: Int { speech.recognizedNumber ?? altitude }

    private var micIcon: some View {
        Canvas { ctx, size in
            let s = size.width / 64
            func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: x * s, y: y * s) }
            var body = Path()
            body.addRoundedRect(in: CGRect(x: 24 * s, y: 8 * s, width: 16 * s, height: 32 * s),
                                cornerSize: CGSize(width: 8 * s, height: 8 * s))
            var arc = Path()
            arc.move(to: p(16, 32))
            arc.addQuadCurve(to: p(32, 48), control: p(16, 48))
            arc.addQuadCurve(to: p(48, 32), control: p(48, 48))
            var stem = Path()
            stem.move(to: p(32, 48)); stem.addLine(to: p(32, 60))
            stem.move(to: p(22, 60)); stem.addLine(to: p(42, 60))
            let style = StrokeStyle(lineWidth: 4, lineCap: .round)
            ctx.stroke(body, with: .color(Palette.orange), style: style)
            ctx.stroke(arc, with: .color(Palette.orange), style: style)
            ctx.stroke(stem, with: .color(Palette.orange), style: style)
        }
        .frame(width: 100, height: 100)
    }

    private func start() {
        Haptics.impact(.medium)
        speech.start()
    }

    private func confirm() {
        speech.stop()
        store.calibrate(altitude: Double(resultValue), pressure: store.livePressure, label: "음성 보정")
        router.pendingOcr = nil
        router.popToRoot()
    }
}

private struct Waveform: View {
    private let heights: [CGFloat] = [16, 32, 48, 36, 52, 24, 40, 20, 36]
    @State private var animate = false

    var body: some View {
        HStack(spacing: 4) {
            ForEach(heights.indices, id: \.self) { i in
                Capsule().fill(Palette.orange)
                    .frame(width: 6, height: animate ? heights[i] : heights[i] * 0.4)
                    .animation(.easeInOut(duration: 0.4 + Double(i) * 0.07).repeatForever(autoreverses: true), value: animate)
            }
        }
        .frame(height: 60)
        .onAppear { animate = true }
    }
}

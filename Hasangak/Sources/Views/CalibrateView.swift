import SwiftUI

struct CalibrateView: View {
    @EnvironmentObject var store: AppStore
    @EnvironmentObject var router: Router

    var body: some View {
        ScreenContainer(variant: .light) {
            Text("시작점 보정")
                .font(.signpost(11)).tracking(1.5)
                .foregroundColor(Palette.orange)
                .padding(.bottom, Spacing.md)

            Text("표지판을\n사진으로")
                .font(.signpost(32, weight: .heavy))
                .foregroundColor(Palette.black)
                .fixedSize(horizontal: false, vertical: true)
                .padding(.bottom, Spacing.xl)

            signIcon
                .frame(maxWidth: .infinity, maxHeight: .infinity)

            Text("해발 표지가 보이게 촬영하세요.\n직접 입력도 가능합니다.")
                .font(.signpost(14))
                .foregroundColor(Palette.gray500)
                .multilineTextAlignment(.center)
                .frame(maxWidth: .infinity)
                .padding(.bottom, Spacing.md)

            AppButton(label: "표지판 찍기", variant: .orange, icon: "📷") { router.push(.camera) }
            Spacer().frame(height: Spacing.sm)
            AppButton(label: "직접 입력", variant: .outline) { router.push(.manualAltitude(initial: nil)) }
            Spacer().frame(height: Spacing.sm)
            AppButton(label: "건너뛰기", variant: .outline) { skip() }
        }
    }

    private var signIcon: some View {
        Canvas { ctx, size in
            let s = min(size.width, size.height) / 100 * 1.6
            let ox = (size.width - 100 * s) / 2
            let oy = (size.height - 100 * s) / 2
            func pt(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: ox + x * s, y: oy + y * s) }
            var board = Path()
            board.addRect(CGRect(x: pt(20, 25).x, y: pt(20, 25).y, width: 60 * s, height: 42 * s))
            ctx.stroke(board, with: .color(Palette.black), style: StrokeStyle(lineWidth: 6))
            var circle = Path()
            circle.addEllipse(in: CGRect(x: pt(40, 36).x, y: pt(40, 36).y, width: 20 * s, height: 20 * s))
            ctx.stroke(circle, with: .color(Palette.black), style: StrokeStyle(lineWidth: 6))
            var post = Path()
            post.addRect(CGRect(x: pt(42, 20).x, y: pt(42, 20).y, width: 16 * s, height: 6 * s))
            ctx.fill(post, with: .color(Palette.black))
        }
        .frame(width: 200, height: 200)
    }

    private func skip() {
        store.calibrate(altitude: 100, pressure: store.livePressure, label: "추정 시작점")
        router.popToRoot()
    }
}

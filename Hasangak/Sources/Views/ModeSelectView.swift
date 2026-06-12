import SwiftUI

struct ModeSelectView: View {
    @EnvironmentObject var store: AppStore
    @EnvironmentObject var router: Router

    var body: some View {
        ScreenContainer(variant: .light) {
            Text("산행 시작")
                .font(.signpost(11)).tracking(1.5)
                .foregroundColor(Palette.orange)
                .padding(.bottom, Spacing.md)

            Text("어떤 산행인가요?")
                .font(.signpost(24, weight: .heavy))
                .foregroundColor(Palette.black)
                .padding(.bottom, Spacing.lg)

            card(title: "당일", sub: "하산 시각 중심", last: false) { go(.day) }
            card(title: "종주", sub: "스테이지·다일 계획", last: true) { go(.through) }

            Spacer()
            Text("설정은 언제든 변경 가능")
                .font(.signpost(11)).tracking(1.5)
                .foregroundColor(Palette.gray500)
                .frame(maxWidth: .infinity, alignment: .center)
        }
    }

    private func go(_ mode: HikeMode) {
        Haptics.impact(.medium)
        store.setMode(mode)
        router.push(.calibrate)
    }

    @ViewBuilder
    private func card(title: String, sub: String, last: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 8) {
                Text(title).font(.signpost(64, weight: .black)).foregroundColor(Palette.black)
                Text(sub).font(.signpost(14)).foregroundColor(Palette.gray500)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.vertical, 32)
            .overlay(alignment: .bottom) {
                if !last { Rectangle().fill(Palette.black).frame(height: 3) }
            }
        }
        .buttonStyle(.plain)
    }
}

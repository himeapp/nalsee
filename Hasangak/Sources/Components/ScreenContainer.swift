import SwiftUI

enum ScreenVariant {
    case light, dark, alert, night

    var background: Color {
        switch self {
        case .light: return Palette.white
        case .dark, .night: return Palette.black
        case .alert: return Palette.red
        }
    }
    var statusBarDark: Bool { self == .light }
}

/// 모든 화면의 공통 컨테이너 — 배경색 + 세이프에어리어 + 24pt 패딩.
struct ScreenContainer<Content: View>: View {
    let variant: ScreenVariant
    @ViewBuilder var content: () -> Content

    init(variant: ScreenVariant = .light, @ViewBuilder content: @escaping () -> Content) {
        self.variant = variant
        self.content = content
    }

    var body: some View {
        ZStack {
            variant.background.ignoresSafeArea()
            VStack(alignment: .leading, spacing: 0) {
                content()
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .padding(.horizontal, Spacing.lg)
            .padding(.top, Spacing.md)
            .padding(.bottom, Spacing.lg)
        }
        .toolbar(.hidden, for: .navigationBar)
        .preferredColorScheme(variant.statusBarDark ? .light : .dark)
    }
}

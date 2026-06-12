import SwiftUI

enum BlockVariant {
    case light, night, invert
    var border: Color {
        switch self {
        case .night: return Palette.red
        case .invert: return Palette.white
        case .light: return Palette.black
        }
    }
}

/// 상단 구분선이 있는 정보 블록.
struct BlockView<Content: View>: View {
    var variant: BlockVariant = .light
    var first: Bool = false
    @ViewBuilder var content: () -> Content

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if !first {
                Rectangle().fill(variant.border).frame(height: 2)
                    .padding(.bottom, 0)
            }
            VStack(alignment: .leading, spacing: 0) {
                content()
            }
            .padding(.vertical, Spacing.md)
        }
        .padding(.top, first ? 0 : 12)
    }
}

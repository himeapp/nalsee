import SwiftUI

enum ButtonVariant {
    case primary, orange, outline, invert

    var bg: Color {
        switch self {
        case .orange: return Palette.orange
        case .outline: return .clear
        case .invert: return Palette.white
        case .primary: return Palette.black
        }
    }
    var fg: Color {
        switch self {
        case .outline, .invert: return Palette.black
        default: return Palette.white
        }
    }
    var border: Color {
        self == .outline ? Palette.black : .clear
    }
}

/// 단일 액션 버튼 — 굵은 테두리, 큰 터치영역(min 64pt), 햅틱.
struct AppButton: View {
    let label: String
    var variant: ButtonVariant = .primary
    var icon: String?
    var action: () -> Void

    var body: some View {
        Button {
            Haptics.impact(.medium)
            action()
        } label: {
            HStack(spacing: 10) {
                if let icon { Text(icon).font(.system(size: 20)) }
                Text(label)
                    .font(.signpost(18, weight: .black))
                    .tracking(-0.3)
            }
            .foregroundColor(variant.fg)
            .frame(maxWidth: .infinity, minHeight: 64)
            .padding(.vertical, 20)
            .padding(.horizontal, Spacing.md)
            .background(variant.bg)
            .overlay(Rectangle().strokeBorder(variant.border, lineWidth: 3))
        }
        .buttonStyle(.plain)
    }
}

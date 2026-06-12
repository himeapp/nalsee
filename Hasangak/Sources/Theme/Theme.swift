import SwiftUI

/// Mountain Signpost 디자인 시스템 — 흑백 베이스 + 알파인 오렌지, 큰 숫자, 굵은 산세리프.
enum Palette {
    static let black = Color(hex: 0x000000)
    static let white = Color(hex: 0xFFFFFF)
    static let orange = Color(hex: 0xFF6600)
    static let green = Color(hex: 0x00B864)
    static let yellow = Color(hex: 0xFFB800)
    static let red = Color(hex: 0xD32F2F)
    static let gray900 = Color(hex: 0x0A0A0A)
    static let gray800 = Color(hex: 0x1A1A1A)
    static let gray700 = Color(hex: 0x2A2A2A)
    static let gray500 = Color(hex: 0x666666)
    static let gray400 = Color(hex: 0x888888)
    static let gray300 = Color(hex: 0xAAAAAA)
    static let gray200 = Color(hex: 0xCCCCCC)
    static let gray100 = Color(hex: 0xEEEEEE)
}

enum StatusLevel: String, Codable {
    case good, caution, danger

    var color: Color {
        switch self {
        case .good: return Palette.green
        case .caution: return Palette.yellow
        case .danger: return Palette.red
        }
    }
}

enum Spacing {
    static let xs: CGFloat = 4
    static let sm: CGFloat = 8
    static let md: CGFloat = 16
    static let lg: CGFloat = 24
    static let xl: CGFloat = 32
    static let xxl: CGFloat = 48
}

extension Font {
    static func signpost(_ size: CGFloat, weight: Font.Weight = .heavy) -> Font {
        .system(size: size, weight: weight, design: .default)
    }
}

extension Color {
    init(hex: UInt32) {
        let r = Double((hex >> 16) & 0xFF) / 255.0
        let g = Double((hex >> 8) & 0xFF) / 255.0
        let b = Double(hex & 0xFF) / 255.0
        self.init(.sRGB, red: r, green: g, blue: b, opacity: 1)
    }
}

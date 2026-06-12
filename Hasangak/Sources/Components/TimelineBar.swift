import SwiftUI

/// 일출~일몰 진행도 + 하산 권장시각 마커.
struct TimelineBar: View {
    var fraction: Double
    var markerFraction: Double?
    var level: StatusLevel = .good
    var night: Bool = false

    private var fill: Color { level.color }
    private var trackBorder: Color { night ? Palette.red : Palette.black }
    private var trackBg: Color { night ? Palette.gray800 : Palette.gray100 }
    private var markerColor: Color { night ? Palette.red : Palette.black }

    var body: some View {
        GeometryReader { geo in
            let w = geo.size.width
            let f = max(0, min(1, fraction))
            ZStack(alignment: .leading) {
                Rectangle().fill(trackBg)
                Rectangle().fill(fill).frame(width: w * f)
                if let mf = markerFraction {
                    Rectangle().fill(markerColor)
                        .frame(width: 4, height: 22)
                        .offset(x: w * max(0, min(1, mf)) - 2, y: -4)
                }
            }
            .overlay(Rectangle().strokeBorder(trackBorder, lineWidth: 2))
        }
        .frame(height: 14)
        .padding(.top, 12)
    }
}

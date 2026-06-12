import SwiftUI

/// 최근 기압 시계열 스파크라인.
struct PressureGraphView: View {
    var samples: [PressureSample]
    var height: CGFloat = 48
    var night: Bool = false

    private var strokeColor: Color { night ? Palette.red : Palette.black }
    private var baselineColor: Color { night ? Palette.red : Palette.gray300 }

    var body: some View {
        GeometryReader { geo in
            let width = geo.size.width
            let recent = Array(samples.suffix(48))
            ZStack {
                if recent.count >= 2 {
                    let pressures = recent.map(\.pressure)
                    let minP = pressures.min()!
                    let maxP = pressures.max()!
                    let range = max(0.5, maxP - minP)
                    let padX: CGFloat = 4, padY: CGFloat = 8
                    let w = width - padX * 2
                    let h = height - padY * 2

                    Path { p in
                        p.move(to: CGPoint(x: 0, y: height - padY))
                        p.addLine(to: CGPoint(x: width, y: height - padY))
                    }
                    .stroke(baselineColor, style: StrokeStyle(lineWidth: 1, dash: [2, 3]))

                    Path { p in
                        for (i, s) in recent.enumerated() {
                            let x = padX + CGFloat(i) / CGFloat(recent.count - 1) * w
                            let y = padY + (1 - CGFloat((s.pressure - minP) / range)) * h
                            if i == 0 { p.move(to: CGPoint(x: x, y: y)) }
                            else { p.addLine(to: CGPoint(x: x, y: y)) }
                        }
                    }
                    .stroke(strokeColor, style: StrokeStyle(lineWidth: 3, lineCap: .round, lineJoin: .round))
                }
            }
        }
        .frame(height: height)
    }
}

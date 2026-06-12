import SwiftUI

/// 상태 = 모양으로 구분 (▲ 양호 / ◆ 주의 / ● 위험). 색약·편광안경 대비.
struct StatusShapeView: View {
    let level: StatusLevel
    var size: CGFloat = 64
    var outline: Bool = false

    private var fill: Color { outline ? .clear : level.color }
    private var stroke: Color { outline ? level.color : Palette.black }
    private var lineWidth: CGFloat { outline ? 5 : 4 }

    var body: some View {
        Canvas { context, _ in
            let path = shapePath(in: CGRect(x: 0, y: 0, width: size, height: size))
            context.fill(path, with: .color(fill))
            context.stroke(path, with: .color(stroke),
                           style: StrokeStyle(lineWidth: lineWidth, lineJoin: .miter))
        }
        .frame(width: size, height: size)
    }

    private func shapePath(in rect: CGRect) -> Path {
        let s = size / 64  // viewBox 64 기준 스케일
        var p = Path()
        switch level {
        case .good:  // 삼각형 32,8 60,56 4,56
            p.move(to: CGPoint(x: 32 * s, y: 8 * s))
            p.addLine(to: CGPoint(x: 60 * s, y: 56 * s))
            p.addLine(to: CGPoint(x: 4 * s, y: 56 * s))
            p.closeSubpath()
        case .caution:  // 마름모 32,4 60,32 32,60 4,32
            p.move(to: CGPoint(x: 32 * s, y: 4 * s))
            p.addLine(to: CGPoint(x: 60 * s, y: 32 * s))
            p.addLine(to: CGPoint(x: 32 * s, y: 60 * s))
            p.addLine(to: CGPoint(x: 4 * s, y: 32 * s))
            p.closeSubpath()
        case .danger:  // 원 cx32 cy32 r26
            p.addEllipse(in: CGRect(x: 6 * s, y: 6 * s, width: 52 * s, height: 52 * s))
        }
        return p
    }
}

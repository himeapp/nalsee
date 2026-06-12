import SwiftUI

struct MainView: View {
    @EnvironmentObject var store: AppStore
    @EnvironmentObject var router: Router

    private var now: Date { store.now }
    private var sun: SunInfo { store.sun }
    private var isThrough: Bool { store.mode == .through }
    private var night: Bool { store.isNight }

    private var forecast: Forecast { Zambretti.forecast(store.pressureSamples, now: now.timeIntervalSince1970 * 1000) }
    private var trailhead: Double { store.trailheadAltitude ?? 100 }
    private var altitude: Int { Int((store.currentAltitude ?? trailhead).rounded()) }
    private var recommended: Date {
        Naismith.recommendedDescentStart(sunset: sun.sunset, currentAltitude: Double(altitude),
                                         trailheadAltitude: trailhead, checkpoints: store.checkpoints)
    }
    private var msToDusk: Double { TimeFormat.msUntil(sun.dusk, now: now) }
    private var msToRecommend: Double { TimeFormat.msUntil(recommended, now: now) }
    private var pastRecommend: Bool { msToRecommend < 0 }
    private var isDanger: Bool { forecast.level == .danger || (pastRecommend && msToDusk < 30 * 60 * 1000) }

    var body: some View {
        Group {
            if isDanger { dangerView }
            else if isThrough { ThroughHikeView() }
            else { dayView }
        }
        .onAppear { if isDanger { Haptics.notify(.warning) } }
        .onChange(of: isDanger) { d in if d { Haptics.notify(.warning) } }
    }

    // MARK: 위험 화면

    private var dangerView: some View {
        ScreenContainer(variant: .alert) {
            Text("긴급").font(.signpost(11)).tracking(1.5)
                .foregroundColor(Palette.white.opacity(0.85))
            VStack(alignment: .leading, spacing: 24) {
                Spacer()
                StatusShapeView(level: .danger, size: 88)
                Text("지금\n하산").font(.signpost(72, weight: .black)).tracking(-2)
                    .foregroundColor(Palette.white)
                Text(pastRecommend ? "하산 시작 \(TimeFormat.duration(-msToRecommend)) 경과" : "강수 임박 · 안전 마진 부족")
                    .font(.signpost(22, weight: .heavy)).foregroundColor(Palette.white)
                Spacer()
            }
            AppButton(label: "확인했습니다", variant: .invert) {}
            Spacer().frame(height: Spacing.sm)
            AppButton(label: "응급 카드", variant: .outline) { router.push(.emergency) }
        }
    }

    // MARK: 당일 화면

    private var dayView: some View {
        let baseColor = night ? Palette.red : Palette.black
        let subColor = night ? Palette.red : Palette.gray500
        let tinyColor = night ? Palette.red : Palette.orange
        let advice = Guides.safetyAdvice(level: forecast.level, mode: .day)
        let dayLightMs = sun.dusk.timeIntervalSince1970 * 1000 - sun.dawn.timeIntervalSince1970 * 1000
        let elapsed = now.timeIntervalSince1970 * 1000 - sun.dawn.timeIntervalSince1970 * 1000
        let progress = max(0, min(1, elapsed / dayLightMs))
        let recommendFraction = (recommended.timeIntervalSince1970 * 1000 - sun.dawn.timeIntervalSince1970 * 1000) / dayLightMs

        return ScreenContainer(variant: night ? .night : .light) {
            Text(night ? "야간 모드" : "남은 햇빛")
                .font(.signpost(11)).tracking(1.5).foregroundColor(tinyColor)
                .padding(.bottom, Spacing.sm)
                .onLongPressGesture { router.push(.settings) }

            if night {
                Text(TimeFormat.clock(now)).font(.signpost(88, weight: .black)).tracking(-3.5)
                    .foregroundColor(baseColor)
                Text("일출 \(TimeFormat.clock(sun.sunrise))").font(.signpost(11)).tracking(1.5)
                    .foregroundColor(subColor).padding(.top, 8)
            } else {
                Text(TimeFormat.durationHM(msToDusk)).font(.signpost(88, weight: .black)).tracking(-3.5)
                    .foregroundColor(baseColor)
                TimelineBar(fraction: progress, markerFraction: recommendFraction, level: forecast.level, night: night)
                Text("하산 시작 권장 \(TimeFormat.clock(recommended))").font(.signpost(11)).tracking(1.5)
                    .foregroundColor(subColor).padding(.top, 8)
            }

            BlockView(variant: night ? .night : .light) {
                HStack(spacing: 16) {
                    StatusShapeView(level: forecast.level, size: 64, outline: night)
                    VStack(alignment: .leading, spacing: 4) {
                        Text(labelFor(forecast.level)).font(.signpost(32, weight: .black)).tracking(-0.7)
                            .foregroundColor(baseColor)
                        Text(advice.primary).font(.signpost(16, weight: .heavy)).foregroundColor(baseColor)
                            .lineLimit(2)
                    }
                }
                Text(forecast.detail).font(.signpost(14)).foregroundColor(subColor).padding(.top, 12)
            }

            BlockView(variant: night ? .night : .light) {
                HStack(alignment: .firstTextBaseline, spacing: 0) {
                    Text("\(altitude)").font(.signpost(64, weight: .black))
                    Text(" m").font(.signpost(24, weight: .bold))
                }.foregroundColor(baseColor)
                Text("현재 고도\(store.trailheadName.map { " · \($0)" } ?? "")")
                    .font(.signpost(11)).tracking(1.5).foregroundColor(subColor).padding(.top, 8)
            }

            BlockView(variant: night ? .night : .light) {
                HStack {
                    Text("기압 6시간").font(.signpost(11)).tracking(1.5).foregroundColor(subColor)
                    Spacer()
                    Text(store.livePressure.map { String(format: "%.1f hPa", $0) } ?? "-")
                        .font(.signpost(11)).tracking(1.5).foregroundColor(subColor)
                }
                PressureGraphView(samples: store.pressureSamples, height: 48, night: night)
            }
            .onLongPressGesture { router.push(.settings) }

            Spacer()
            AppButton(label: "표지판", variant: night ? .invert : .primary, icon: "📷") { router.push(.camera) }
        }
    }

    private func labelFor(_ level: StatusLevel) -> String {
        switch level {
        case .caution: return "서두르세요"
        case .danger: return "위험"
        case .good: return "양호"
        }
    }
}

private struct ThroughHikeView: View {
    @EnvironmentObject var store: AppStore
    @EnvironmentObject var router: Router

    private var forecast: Forecast {
        Zambretti.forecast(store.pressureSamples, now: store.now.timeIntervalSince1970 * 1000)
    }
    private var dayNumber: Int {
        guard let started = store.startedAt else { return 1 }
        let elapsedMs: Double = store.now.timeIntervalSince1970 * 1000 - started
        let dayMs: Double = 24 * 3600 * 1000
        return Int(elapsedMs / dayMs) + 1
    }
    private var tomorrow: Date {
        Calendar.current.date(byAdding: .day, value: 1, to: store.sun.sunrise) ?? store.sun.sunrise
    }

    var body: some View {
        ScreenContainer(variant: .light) {
            Text("종주 · \(dayNumber)일차").font(.signpost(11)).tracking(1.5)
                .foregroundColor(Palette.orange).padding(.bottom, Spacing.sm)
            shelterBlock
            statusBlock
            sunriseBlock
            Spacer()
            AppButton(label: "표지판", variant: .primary, icon: "📷") { router.push(.camera) }
            Spacer().frame(height: Spacing.sm)
            AppButton(label: "응급 카드", variant: .outline) { router.push(.emergency) }
        }
    }

    private var shelterBlock: some View {
        BlockView(variant: .light, first: true) {
            Text("다음 대피소까지").font(.signpost(11)).tracking(1.5).foregroundColor(Palette.gray500)
            Text("2:40").font(.signpost(76, weight: .black)).foregroundColor(Palette.black)
            Text("도착 14:30 · 일몰 \(TimeFormat.clock(store.sun.sunset))")
                .font(.signpost(11)).tracking(1.5).foregroundColor(Palette.gray500)
        }
    }

    private var statusBlock: some View {
        BlockView(variant: .light) {
            HStack(spacing: 16) {
                StatusShapeView(level: forecast.level, size: 56)
                Text(forecast.level == .good ? "진행 양호" : forecast.level == .caution ? "주의" : "위험")
                    .font(.signpost(28, weight: .heavy)).foregroundColor(Palette.black)
            }
            Text(forecast.detail).font(.signpost(14)).foregroundColor(Palette.gray500).padding(.top, 12)
        }
    }

    private var sunriseBlock: some View {
        BlockView(variant: .light) {
            Text("내일 일출").font(.signpost(11)).tracking(1.5).foregroundColor(Palette.gray500)
            Text(TimeFormat.clock(tomorrow)).font(.signpost(40, weight: .black)).foregroundColor(Palette.black)
            Text("알람 04:30 예정").font(.signpost(11)).tracking(1.5)
                .foregroundColor(Palette.gray500).padding(.top, 4)
        }
    }
}

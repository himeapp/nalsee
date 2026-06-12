import Foundation

struct SunInfo {
    var sunrise: Date
    var sunset: Date
    var dawn: Date    // 시민박명 시작 (-6°)
    var dusk: Date    // 시민박명 끝 (-6°)
    var solarNoon: Date
}

struct GeoLocation: Codable, Equatable {
    var lat: Double
    var lon: Double
    var name: String
}

/// suncalc 알고리즘의 Swift 포트 (오프라인 일출/일몰/박명 계산).
enum Astronomy {
    static let defaultLocation = GeoLocation(lat: 37.5665, lon: 126.978, name: "서울 (기본값)")

    private static let rad = Double.pi / 180
    private static let dayMs = 86_400_000.0
    private static let J1970 = 2_440_588.0
    private static let J2000 = 2_451_545.0
    private static let e = (Double.pi / 180) * 23.4397  // 황도 경사

    private static func toJulian(_ date: Date) -> Double {
        date.timeIntervalSince1970 * 1000 / dayMs - 0.5 + J1970
    }
    private static func fromJulian(_ j: Double) -> Date {
        Date(timeIntervalSince1970: (j + 0.5 - J1970) * dayMs / 1000)
    }
    private static func toDays(_ date: Date) -> Double { toJulian(date) - J2000 }

    private static func solarMeanAnomaly(_ d: Double) -> Double { rad * (357.5291 + 0.98560028 * d) }

    private static func eclipticLongitude(_ M: Double) -> Double {
        let C = rad * (1.9148 * sin(M) + 0.02 * sin(2 * M) + 0.0003 * sin(3 * M))
        let P = rad * 102.9372
        return M + C + P + Double.pi
    }

    private static func declination(_ l: Double, _ b: Double) -> Double {
        asin(sin(b) * cos(e) + cos(b) * sin(e) * sin(l))
    }

    private static func julianCycle(_ d: Double, _ lw: Double) -> Double {
        (d - 0.0009 - lw / (2 * Double.pi)).rounded()
    }
    private static func approxTransit(_ Ht: Double, _ lw: Double, _ n: Double) -> Double {
        0.0009 + (Ht + lw) / (2 * Double.pi) + n
    }
    private static func solarTransitJ(_ ds: Double, _ M: Double, _ L: Double) -> Double {
        J2000 + ds + 0.0053 * sin(M) - 0.0069 * sin(2 * L)
    }
    private static func hourAngle(_ h: Double, _ phi: Double, _ d: Double) -> Double {
        acos((sin(h) - sin(phi) * sin(d)) / (cos(phi) * cos(d)))
    }
    private static func getSetJ(_ h: Double, _ lw: Double, _ phi: Double, _ dec: Double,
                               _ n: Double, _ M: Double, _ L: Double) -> Double {
        let w = hourAngle(h, phi, dec)
        let a = approxTransit(w, lw, n)
        return solarTransitJ(a, M, L)
    }

    static func sunInfo(date: Date, lat: Double, lon: Double) -> SunInfo {
        let lw = rad * -lon
        let phi = rad * lat
        let d = toDays(date)
        let n = julianCycle(d, lw)
        let ds = approxTransit(0, lw, n)
        let M = solarMeanAnomaly(ds)
        let L = eclipticLongitude(M)
        let dec = declination(L, 0)
        let Jnoon = solarTransitJ(ds, M, L)

        func times(angleDeg: Double) -> (rise: Date, set: Date) {
            let Jset = getSetJ(angleDeg * rad, lw, phi, dec, n, M, L)
            let Jrise = Jnoon - (Jset - Jnoon)
            return (fromJulian(Jrise), fromJulian(Jset))
        }

        let sun = times(angleDeg: -0.833)
        let civil = times(angleDeg: -6)
        return SunInfo(sunrise: sun.rise, sunset: sun.set,
                       dawn: civil.rise, dusk: civil.set,
                       solarNoon: fromJulian(Jnoon))
    }
}

// MARK: - 시간 포맷팅 헬퍼

enum TimeFormat {
    static func msUntil(_ target: Date, now: Date = Date()) -> Double {
        (target.timeIntervalSince1970 - now.timeIntervalSince1970) * 1000
    }

    static func clock(_ date: Date) -> String {
        let c = Calendar.current.dateComponents([.hour, .minute], from: date)
        return String(format: "%02d:%02d", c.hour ?? 0, c.minute ?? 0)
    }

    /// `0:00` 형태 (음수면 0:00). main 화면 남은 햇빛.
    static func durationHM(_ ms: Double) -> String {
        if ms < 0 { return "0:00" }
        let total = Int(ms / 60000)
        return String(format: "%d:%02d", total / 60, total % 60)
    }

    /// `-45분`, `1:05` 형태. 경과/잔여 시간 표시.
    static func duration(_ ms: Double) -> String {
        let sign = ms < 0 ? "-" : ""
        let total = Int(abs(ms) / 60000)
        let h = total / 60, m = total % 60
        if h == 0 { return "\(sign)\(m)분" }
        return String(format: "%@%d:%02d", sign, h, m)
    }
}

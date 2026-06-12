export type PressureSample = {
  pressure: number;
  timestamp: number;
};

export type Trend = 'rising_fast' | 'rising' | 'steady' | 'falling' | 'falling_fast';

export type Forecast = {
  trend: Trend;
  delta3h: number | null;
  level: 'good' | 'caution' | 'danger';
  headline: string;
  detail: string;
  hoursToRain: number | null;
};

const THRESHOLD_FAST = 3.0;
const THRESHOLD_SLOW = 1.5;

export function classifyTrend(delta3h: number | null): Trend {
  if (delta3h === null) return 'steady';
  if (delta3h >= THRESHOLD_FAST) return 'rising_fast';
  if (delta3h >= THRESHOLD_SLOW) return 'rising';
  if (delta3h <= -THRESHOLD_FAST) return 'falling_fast';
  if (delta3h <= -THRESHOLD_SLOW) return 'falling';
  return 'steady';
}

export function delta3Hours(samples: PressureSample[], now: number = Date.now()): number | null {
  if (samples.length < 2) return null;
  const threeHoursAgo = now - 3 * 60 * 60 * 1000;
  const recent = samples[samples.length - 1];
  let oldest: PressureSample | null = null;
  for (const s of samples) {
    if (s.timestamp <= threeHoursAgo) oldest = s;
    else break;
  }
  if (!oldest) {
    oldest = samples[0];
    const span = (recent.timestamp - oldest.timestamp) / (60 * 60 * 1000);
    if (span < 0.25) return null;
    return ((recent.pressure - oldest.pressure) / span) * 3;
  }
  return recent.pressure - oldest.pressure;
}

export function forecast(samples: PressureSample[], now: number = Date.now()): Forecast {
  const delta = delta3Hours(samples, now);
  const trend = classifyTrend(delta);

  switch (trend) {
    case 'rising_fast':
      return {
        trend, delta3h: delta,
        level: 'good',
        headline: '날씨 호전',
        detail: '기압 급상승 · 맑음 지속 예상',
        hoursToRain: null,
      };
    case 'rising':
      return {
        trend, delta3h: delta,
        level: 'good',
        headline: '안정',
        detail: '기압 상승 · 강수 가능성 낮음',
        hoursToRain: null,
      };
    case 'steady':
      return {
        trend, delta3h: delta,
        level: 'good',
        headline: '양호',
        detail: '기압 안정 · 강수 신호 없음',
        hoursToRain: null,
      };
    case 'falling':
      return {
        trend, delta3h: delta,
        level: 'caution',
        headline: '주의',
        detail: `기압 ${delta?.toFixed(1)}hPa 하강 · 6~12시간 내 변화 가능`,
        hoursToRain: 8,
      };
    case 'falling_fast':
      return {
        trend, delta3h: delta,
        level: 'danger',
        headline: '강수 임박',
        detail: `기압 ${delta?.toFixed(1)}hPa 급강하 · 1~3시간 내 비 가능`,
        hoursToRain: 2,
      };
  }
}

export function classicalZambretti(
  pressure: number,
  trend: Trend,
  isSummer: boolean = true,
): string {
  let Z: number;
  if (trend === 'rising' || trend === 'rising_fast') {
    Z = Math.round(130 - pressure / 81);
  } else if (trend === 'falling' || trend === 'falling_fast') {
    Z = Math.round(179 - (2 * pressure) / 129);
  } else {
    Z = Math.round(147 - (5 * pressure) / 376);
  }
  Z = Math.max(0, Math.min(31, Z));

  const codes = [
    '쾌청 안정',
    '맑음',
    '맑음, 후 변화 예상',
    '맑음, 점차 더워짐',
    '맑음, 따뜻해짐',
    '맑고 안정',
    '맑음, 강수 가능',
    '맑음 후 비',
    '대체로 맑음',
    '맑음, 바람 강해짐',
    '맑음 또는 흐림',
    '구름 많음',
    '구름 점차 많아짐',
    '구름, 강수 가능',
    '구름, 흐려짐',
    '구름, 안정',
    '구름, 점차 호전',
    '구름, 따뜻해짐',
    '주기적 강수',
    '강수 곧 시작',
    '비 또는 눈, 후 호전',
    '비 또는 눈, 강해짐',
    '비 또는 눈',
    '강수, 강풍',
    '강수, 강풍 후 호전',
    '강수, 거센 강풍',
    '폭풍, 후 호전',
    '폭풍, 강수',
    '폭풍, 강풍',
    '폭풍, 거센 비',
    '폭풍',
    '폭풍',
  ];
  return codes[Z] ?? '판단 불가';
}

import type { PressureSample } from './zambretti';

export type PressureScenarioName =
  | 'live'
  | 'stable'
  | 'slow_rise'
  | 'slow_fall'
  | 'fast_fall'
  | 'recovering';

export const PRESSURE_SCENARIOS: { key: PressureScenarioName; label: string; desc: string }[] = [
  { key: 'live', label: '실시간', desc: '센서·mock 그대로' },
  { key: 'stable', label: '안정', desc: '거의 변화 없음 → ▲ 양호' },
  { key: 'slow_rise', label: '완만 상승', desc: '+1.5hPa/3h → ▲ 양호' },
  { key: 'slow_fall', label: '완만 하강', desc: '-2.0hPa/3h → ◆ 주의' },
  { key: 'fast_fall', label: '급강하', desc: '-4.0hPa/3h → ● 위험' },
  { key: 'recovering', label: '회복', desc: '하강 후 반등 → 위험→양호 전이' },
];

export type LocationPresetKey = 'seoul' | 'seorak' | 'jiri' | 'halla';

export const LOCATION_PRESETS: { key: LocationPresetKey; name: string; lat: number; lon: number }[] = [
  { key: 'seoul', name: '서울 (도봉산)', lat: 37.6885, lon: 127.0202 },
  { key: 'seorak', name: '설악산', lat: 38.1196, lon: 128.4655 },
  { key: 'jiri', name: '지리산', lat: 35.3370, lon: 127.7307 },
  { key: 'halla', name: '한라산', lat: 33.3617, lon: 126.5292 },
];

export function generatePressureScenario(
  scenario: PressureScenarioName,
  now: number = Date.now(),
): PressureSample[] {
  const POINTS = 25;
  const INTERVAL_MS = 15 * 60 * 1000;
  const samples: PressureSample[] = [];

  for (let i = 0; i < POINTS; i++) {
    const minutesAgo = (POINTS - 1 - i) * 15;
    const t = now - minutesAgo * 60 * 1000;
    const h = minutesAgo / 60;
    let p = 1013;

    switch (scenario) {
      case 'live':
      case 'stable':
        p = 1013 + (Math.random() - 0.5) * 0.3;
        break;
      case 'slow_rise':
        p = 1011 + (3 - Math.min(h, 3)) * 0.5 + (Math.random() - 0.5) * 0.3;
        break;
      case 'slow_fall':
        p = 1015 - (3 - Math.min(h, 3)) * 0.67 + (Math.random() - 0.5) * 0.3;
        break;
      case 'fast_fall':
        p = 1015 - Math.max(0, 3 - h) * 1.4 + (Math.random() - 0.5) * 0.3;
        break;
      case 'recovering':
        if (h > 3) {
          p = 1015 - (6 - h) * 1.0 + (Math.random() - 0.5) * 0.3;
        } else {
          p = 1012 + (3 - h) * 0.8 + (Math.random() - 0.5) * 0.3;
        }
        break;
    }
    samples.push({ pressure: p, timestamp: t });
  }
  return samples;
}

export type SeedScenarioKey =
  | 'fresh_start_day'
  | 'midhike_day'
  | 'near_deadline_day'
  | 'fresh_start_through'
  | 'day3_through'
  | 'emergency';

export const SEED_SCENARIOS: { key: SeedScenarioKey; label: string; desc: string }[] = [
  { key: 'fresh_start_day', label: '당일 · 막 시작', desc: '시작점 100m, 0분 경과' },
  { key: 'midhike_day', label: '당일 · 산행 중', desc: '850m, 2시간 경과, 체크포인트 2개' },
  { key: 'near_deadline_day', label: '당일 · 마지노선 임박', desc: '하산 권장 시각 −15분' },
  { key: 'fresh_start_through', label: '종주 · 1일차 시작', desc: '600m, 종주 모드' },
  { key: 'day3_through', label: '종주 · 3일차', desc: '시작 48h 전, 1200m' },
  { key: 'emergency', label: '응급', desc: '저배터리 + 급강하' },
];

export type Seed = {
  mode: 'day' | 'through';
  startedAtOffsetMs: number;
  trailheadAltitude: number;
  currentAltitude: number;
  trailheadName: string;
  checkpoints: Array<{ altitude: number; timestampOffsetMs: number; label?: string }>;
  pressureScenario?: PressureScenarioName;
  batteryOverride?: number | null;
  timeOffsetMs?: number;
};

export function getSeed(key: SeedScenarioKey): Seed {
  switch (key) {
    case 'fresh_start_day':
      return {
        mode: 'day',
        startedAtOffsetMs: 0,
        trailheadAltitude: 100,
        currentAltitude: 100,
        trailheadName: '시작점',
        checkpoints: [{ altitude: 100, timestampOffsetMs: 0, label: '시작점' }],
        pressureScenario: 'stable',
      };
    case 'midhike_day':
      return {
        mode: 'day',
        startedAtOffsetMs: -2 * 3600 * 1000,
        trailheadAltitude: 100,
        currentAltitude: 850,
        trailheadName: '도봉산 입구',
        checkpoints: [
          { altitude: 100, timestampOffsetMs: -2 * 3600 * 1000, label: '도봉산 입구' },
          { altitude: 450, timestampOffsetMs: -75 * 60 * 1000, label: '중간 안내판' },
          { altitude: 850, timestampOffsetMs: -10 * 60 * 1000, label: '능선 안부' },
        ],
        pressureScenario: 'stable',
      };
    case 'near_deadline_day':
      return {
        mode: 'day',
        startedAtOffsetMs: -5 * 3600 * 1000,
        trailheadAltitude: 100,
        currentAltitude: 1100,
        trailheadName: '주차장',
        checkpoints: [
          { altitude: 100, timestampOffsetMs: -5 * 3600 * 1000, label: '주차장' },
          { altitude: 1100, timestampOffsetMs: -20 * 60 * 1000, label: '정상' },
        ],
        pressureScenario: 'slow_fall',
      };
    case 'fresh_start_through':
      return {
        mode: 'through',
        startedAtOffsetMs: -1 * 3600 * 1000,
        trailheadAltitude: 600,
        currentAltitude: 600,
        trailheadName: '대청봉 들머리',
        checkpoints: [{ altitude: 600, timestampOffsetMs: -1 * 3600 * 1000, label: '들머리' }],
        pressureScenario: 'stable',
      };
    case 'day3_through':
      return {
        mode: 'through',
        startedAtOffsetMs: -48 * 3600 * 1000,
        trailheadAltitude: 600,
        currentAltitude: 1200,
        trailheadName: '대청봉 들머리',
        checkpoints: [
          { altitude: 600, timestampOffsetMs: -48 * 3600 * 1000, label: '들머리' },
          { altitude: 900, timestampOffsetMs: -36 * 3600 * 1000, label: '대피소1' },
          { altitude: 1200, timestampOffsetMs: -10 * 60 * 1000, label: '능선' },
        ],
        pressureScenario: 'stable',
      };
    case 'emergency':
      return {
        mode: 'day',
        startedAtOffsetMs: -4 * 3600 * 1000,
        trailheadAltitude: 200,
        currentAltitude: 1280,
        trailheadName: '대청봉 들머리',
        checkpoints: [
          { altitude: 200, timestampOffsetMs: -4 * 3600 * 1000, label: '들머리' },
          { altitude: 1280, timestampOffsetMs: -30 * 60 * 1000, label: '정상부' },
        ],
        pressureScenario: 'fast_fall',
        batteryOverride: 0.08,
      };
  }
}

export const OCR_SAMPLES = [
  { label: '명시 키워드 (높음)', text: '해발 850m', expectedAltitude: 850, expectedConfidence: 'high' as const },
  { label: '영문 키워드 (높음)', text: 'Elev. 1240 m', expectedAltitude: 1240, expectedConfidence: 'high' as const },
  { label: '단일 m 단위 (보통)', text: '대청봉 1708m 안내', expectedAltitude: 1708, expectedConfidence: 'medium' as const },
  { label: '여러 후보 (낮음)', text: '거리 200m 정상 1280m', expectedAltitude: 1280, expectedConfidence: 'low' as const },
  { label: '고도 없음 (실패)', text: '국립공원 안내 표지판', expectedAltitude: null, expectedConfidence: 'low' as const },
  { label: '범위 초과 (실패)', text: '해발 50000m', expectedAltitude: null, expectedConfidence: 'low' as const },
];

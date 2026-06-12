import { delta3Hours, forecast, classifyTrend } from './zambretti';
import { getSunInfo, formatClock } from './astronomy';
import {
  ascentTime,
  descentTime,
  safeDescent,
  userPace,
  estimateDescent,
  recommendedDescentStart,
} from './naismith';
import { extractAltitude } from './ocr';
import { safetyAdvice } from './guides';
import { generatePressureScenario, getSeed } from './qa';

export type AssertionResult = {
  id: string;
  group: string;
  description: string;
  passed: boolean;
  expected?: string;
  actual?: string;
  error?: string;
};

type AssertionFn = () => Omit<AssertionResult, 'id' | 'group'>;

function check(description: string, fn: () => boolean): Omit<AssertionResult, 'id' | 'group'> {
  try {
    return { description, passed: fn() };
  } catch (err) {
    return {
      description,
      passed: false,
      error: (err as Error).message,
    };
  }
}

function checkValue<T>(
  description: string,
  expectedFn: () => T,
  actualFn: () => T,
): Omit<AssertionResult, 'id' | 'group'> {
  try {
    const exp = expectedFn();
    const act = actualFn();
    const eq = JSON.stringify(exp) === JSON.stringify(act);
    return {
      description,
      passed: eq,
      expected: String(exp),
      actual: String(act),
    };
  } catch (err) {
    return { description, passed: false, error: (err as Error).message };
  }
}

const ASSERTIONS: { group: string; tests: { id: string; fn: AssertionFn }[] }[] = [
  {
    group: 'Zambretti 기상 알고리즘',
    tests: [
      {
        id: 'zb-null',
        fn: () =>
          check('빈 샘플에서 trend = steady', () => classifyTrend(null) === 'steady'),
      },
      {
        id: 'zb-boundaries',
        fn: () =>
          check(
            'trend 경계값 정확 (-3.5/-2/0/2/3.5)',
            () =>
              classifyTrend(-3.5) === 'falling_fast' &&
              classifyTrend(-2) === 'falling' &&
              classifyTrend(0) === 'steady' &&
              classifyTrend(2) === 'rising' &&
              classifyTrend(3.5) === 'rising_fast',
          ),
      },
      {
        id: 'zb-delta',
        fn: () => {
          const now = Date.now();
          const samples = [
            { pressure: 1015, timestamp: now - 3 * 3600 * 1000 },
            { pressure: 1013, timestamp: now },
          ];
          const d = delta3Hours(samples, now);
          return check('Δ3h 계산 정확', () => d !== null && Math.abs(d - -2) < 0.001);
        },
      },
      {
        id: 'zb-fast-fall-danger',
        fn: () => {
          const samples = generatePressureScenario('fast_fall');
          const f = forecast(samples);
          return check(
            "fast_fall 시나리오 → level=danger",
            () => f.level === 'danger' && f.trend === 'falling_fast',
          );
        },
      },
      {
        id: 'zb-slow-fall-caution',
        fn: () => {
          const samples = generatePressureScenario('slow_fall');
          const f = forecast(samples);
          return check(
            'slow_fall → level=caution',
            () => f.level === 'caution',
          );
        },
      },
      {
        id: 'zb-stable-good',
        fn: () => {
          const samples = generatePressureScenario('stable');
          const f = forecast(samples);
          return check('stable → level=good', () => f.level === 'good');
        },
      },
    ],
  },
  {
    group: '천문 (suncalc)',
    tests: [
      {
        id: 'sun-seoul',
        fn: () => {
          const sun = getSunInfo(new Date(), 37.5665, 126.978);
          return check(
            '서울 일출/일몰 유효한 Date',
            () =>
              sun.sunrise instanceof Date &&
              !isNaN(sun.sunrise.getTime()) &&
              sun.sunset instanceof Date &&
              !isNaN(sun.sunset.getTime()) &&
              sun.sunset > sun.sunrise,
          );
        },
      },
      {
        id: 'sun-halla-later-than-seoul',
        fn: () => {
          const today = new Date();
          const seoul = getSunInfo(today, 37.5665, 126.978);
          const halla = getSunInfo(today, 33.3617, 126.5292);
          return check(
            '한라산 일몰이 서울보다 빠르거나 늦음 (위도·경도 효과)',
            () => {
              const diff = Math.abs(halla.sunset.getTime() - seoul.sunset.getTime());
              return diff > 60 * 1000 && diff < 30 * 60 * 1000;
            },
          );
        },
      },
      {
        id: 'sun-dusk-after-sunset',
        fn: () => {
          const sun = getSunInfo(new Date(), 37.5665, 126.978);
          return check(
            '시민박명 끝 > 일몰',
            () => sun.dusk.getTime() > sun.sunset.getTime(),
          );
        },
      },
    ],
  },
  {
    group: 'Naismith 하산',
    tests: [
      {
        id: 'naismith-positive',
        fn: () =>
          check('상승 시간 > 0', () => ascentTime(5, 600) > 0 && ascentTime(0, 0) === 0),
      },
      {
        id: 'naismith-descent-less',
        fn: () => check('하산 < 상승', () => descentTime(5, 600) < ascentTime(5, 600)),
      },
      {
        id: 'naismith-safe-buffer',
        fn: () => check('안전 버퍼 적용', () => safeDescent(5, 600) > descentTime(5, 600)),
      },
      {
        id: 'naismith-pace-empty',
        fn: () => check('빈 체크포인트 → 페이스 없음', () => userPace([]).confidence === 'none'),
      },
      {
        id: 'naismith-recommend-before-sunset',
        fn: () => {
          const sunset = new Date(Date.now() + 4 * 3600 * 1000);
          const r = recommendedDescentStart(sunset, 800, 100, []);
          return check('권장 하산 시각 < 일몰', () => r.getTime() < sunset.getTime());
        },
      },
      {
        id: 'naismith-pace-source',
        fn: () => {
          const now = Date.now();
          const cps = [
            { altitude: 100, timestamp: now - 3 * 3600 * 1000 },
            { altitude: 400, timestamp: now - 2 * 3600 * 1000 },
            { altitude: 700, timestamp: now - 3600 * 1000 },
            { altitude: 1000, timestamp: now },
          ];
          const e = estimateDescent(1000, 100, cps);
          return check('충분한 체크포인트 시 페이스 사용', () => e.source === 'pace');
        },
      },
    ],
  },
  {
    group: 'OCR 패턴 매처',
    tests: [
      {
        id: 'ocr-keyword-high',
        fn: () =>
          check(
            '해발 키워드 → 신뢰도 높음',
            () => {
              const r = extractAltitude('해발 850m');
              return r.altitude === 850 && r.confidence === 'high';
            },
          ),
      },
      {
        id: 'ocr-elev-keyword',
        fn: () =>
          check(
            'Elev. 키워드 → 영문 인식',
            () => {
              const r = extractAltitude('Elev. 1240 m');
              return r.altitude === 1240 && r.confidence === 'high';
            },
          ),
      },
      {
        id: 'ocr-multi-largest',
        fn: () =>
          check(
            '다중 후보 → 가장 큰 값',
            () => extractAltitude('거리 200m 정상 1280m').altitude === 1280,
          ),
      },
      {
        id: 'ocr-no-altitude',
        fn: () =>
          check(
            '고도 없는 텍스트 → null',
            () => extractAltitude('표지판이 흐림').altitude === null,
          ),
      },
      {
        id: 'ocr-range-filter',
        fn: () =>
          check(
            '범위 초과 (50000m) → 거부',
            () => extractAltitude('해발 50000m').altitude === null,
          ),
      },
    ],
  },
  {
    group: '안전 가이드',
    tests: [
      {
        id: 'advice-day-good',
        fn: () =>
          check(
            'good × day → "계획대로 진행"',
            () => safetyAdvice('good', 'day').primary === '계획대로 진행',
          ),
      },
      {
        id: 'advice-danger-day',
        fn: () =>
          check(
            'danger × day → "즉시 하산"',
            () => safetyAdvice('danger', 'day').primary === '즉시 하산',
          ),
      },
      {
        id: 'advice-danger-through',
        fn: () =>
          check(
            'danger × through → "안전점 대기"',
            () => safetyAdvice('danger', 'through').primary === '안전점 대기',
          ),
      },
    ],
  },
  {
    group: '시드 일관성',
    tests: [
      {
        id: 'seed-midhike-has-cps',
        fn: () =>
          check(
            'midhike_day 시드 체크포인트 3개',
            () => getSeed('midhike_day').checkpoints.length === 3,
          ),
      },
      {
        id: 'seed-emergency-low-battery',
        fn: () =>
          check(
            'emergency 시드 배터리 mock 설정됨',
            () => getSeed('emergency').batteryOverride === 0.08,
          ),
      },
      {
        id: 'seed-day3-through',
        fn: () =>
          check(
            'day3_through 시작시각 -48h',
            () => getSeed('day3_through').startedAtOffsetMs === -48 * 3600 * 1000,
          ),
      },
    ],
  },
  {
    group: '포맷터',
    tests: [
      {
        id: 'fmt-clock-pad',
        fn: () =>
          check(
            'formatClock 0-pad',
            () => formatClock(new Date('2026-01-01T05:07:00')) === '05:07',
          ),
      },
    ],
  },
];

export function runAllAssertions(): AssertionResult[] {
  const results: AssertionResult[] = [];
  for (const { group, tests } of ASSERTIONS) {
    for (const t of tests) {
      const partial = t.fn();
      results.push({ id: t.id, group, ...partial });
    }
  }
  return results;
}

export function summarize(results: AssertionResult[]) {
  const passed = results.filter((r) => r.passed).length;
  const failed = results.length - passed;
  return { passed, failed, total: results.length };
}

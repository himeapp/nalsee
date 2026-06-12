import { delta3Hours, forecast, classifyTrend } from '../zambretti';
import { getSunInfo, formatClock, formatDuration } from '../astronomy';
import {
  ascentTime,
  descentTime,
  safeDescent,
  userPace,
  estimateDescent,
  recommendedDescentStart,
} from '../naismith';
import { extractAltitude } from '../ocr';

type T = { name: string; check: () => boolean };

const tests: T[] = [
  {
    name: 'zambretti: classifyTrend handles null',
    check: () => classifyTrend(null) === 'steady',
  },
  {
    name: 'zambretti: classifyTrend boundaries',
    check: () =>
      classifyTrend(-3.5) === 'falling_fast' &&
      classifyTrend(-2.0) === 'falling' &&
      classifyTrend(0) === 'steady' &&
      classifyTrend(2.0) === 'rising' &&
      classifyTrend(3.5) === 'rising_fast',
  },
  {
    name: 'zambretti: delta3Hours with empty array',
    check: () => delta3Hours([]) === null,
  },
  {
    name: 'zambretti: delta3Hours computes correctly',
    check: () => {
      const now = Date.now();
      const samples = [
        { pressure: 1015, timestamp: now - 3 * 3600 * 1000 },
        { pressure: 1013, timestamp: now },
      ];
      const d = delta3Hours(samples, now);
      return d !== null && Math.abs(d - -2) < 0.001;
    },
  },
  {
    name: 'zambretti: forecast returns danger on fast fall',
    check: () => {
      const now = Date.now();
      const samples = [
        { pressure: 1018, timestamp: now - 3 * 3600 * 1000 },
        { pressure: 1010, timestamp: now },
      ];
      const f = forecast(samples, now);
      return f.level === 'danger' && f.trend === 'falling_fast';
    },
  },
  {
    name: 'astronomy: getSunInfo returns valid dates',
    check: () => {
      const sun = getSunInfo(new Date(), 37.5665, 126.978);
      return sun.sunrise instanceof Date && sun.sunset instanceof Date;
    },
  },
  {
    name: 'astronomy: formatClock pads zeros',
    check: () => formatClock(new Date('2026-01-01T05:07:00')) === '05:07',
  },
  {
    name: 'astronomy: formatDuration handles negative',
    check: () => formatDuration(-3600000).startsWith('-'),
  },
  {
    name: 'naismith: ascentTime non-negative',
    check: () => ascentTime(5, 600) > 0 && ascentTime(0, 0) === 0,
  },
  {
    name: 'naismith: descent < ascent',
    check: () => descentTime(5, 600) < ascentTime(5, 600),
  },
  {
    name: 'naismith: safeDescent > descent',
    check: () => safeDescent(5, 600) > descentTime(5, 600),
  },
  {
    name: 'naismith: userPace empty',
    check: () => userPace([]).confidence === 'none',
  },
  {
    name: 'naismith: userPace with samples',
    check: () => {
      const now = Date.now();
      const cps = [
        { altitude: 100, timestamp: now - 60 * 60 * 1000 },
        { altitude: 400, timestamp: now },
      ];
      const p = userPace(cps);
      return p.metersPerMinute != null && p.metersPerMinute > 0;
    },
  },
  {
    name: 'naismith: estimateDescent uses pace when available',
    check: () => {
      const now = Date.now();
      const cps = [
        { altitude: 100, timestamp: now - 3 * 3600 * 1000 },
        { altitude: 400, timestamp: now - 2 * 3600 * 1000 },
        { altitude: 700, timestamp: now - 3600 * 1000 },
        { altitude: 1000, timestamp: now },
      ];
      const e = estimateDescent(1000, 100, cps);
      return e.source === 'pace' && e.ms > 0;
    },
  },
  {
    name: 'naismith: recommendedDescentStart before sunset',
    check: () => {
      const sunset = new Date(Date.now() + 4 * 3600 * 1000);
      const r = recommendedDescentStart(sunset, 800, 100, []);
      return r.getTime() < sunset.getTime();
    },
  },
  {
    name: 'ocr: extracts altitude with 해발 keyword',
    check: () => {
      const r = extractAltitude('해발 850m');
      return r.altitude === 850 && r.confidence === 'high';
    },
  },
  {
    name: 'ocr: extracts altitude with Elev keyword',
    check: () => {
      const r = extractAltitude('Elev. 1240 m');
      return r.altitude === 1240 && r.confidence === 'high';
    },
  },
  {
    name: 'ocr: picks largest plausible when ambiguous',
    check: () => {
      const r = extractAltitude('거리 200m 정상 1280m');
      return r.altitude === 1280;
    },
  },
  {
    name: 'ocr: returns null when no candidates',
    check: () => {
      const r = extractAltitude('표지판이 너무 흐려서 안 보임');
      return r.altitude === null && r.confidence === 'low';
    },
  },
  {
    name: 'ocr: rejects out-of-range numbers',
    check: () => {
      const r = extractAltitude('해발 50000m');
      return r.altitude === null;
    },
  },
];

let passed = 0;
let failed = 0;
for (const t of tests) {
  try {
    const ok = t.check();
    if (ok) {
      console.log(`PASS  ${t.name}`);
      passed++;
    } else {
      console.log(`FAIL  ${t.name}`);
      failed++;
    }
  } catch (err) {
    console.log(`ERROR ${t.name} — ${(err as Error).message}`);
    failed++;
  }
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);

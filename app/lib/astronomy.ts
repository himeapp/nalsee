import SunCalc from 'suncalc';

export type SunInfo = {
  sunrise: Date;
  sunset: Date;
  dawn: Date;
  dusk: Date;
  solarNoon: Date;
};

export function getSunInfo(date: Date, lat: number, lon: number): SunInfo {
  const t = SunCalc.getTimes(date, lat, lon);
  return {
    sunrise: t.sunrise,
    sunset: t.sunset,
    dawn: t.dawn,
    dusk: t.dusk,
    solarNoon: t.solarNoon,
  };
}

export function msUntil(target: Date, now: Date = new Date()): number {
  return target.getTime() - now.getTime();
}

export function formatHM(ms: number): { h: number; m: number; sign: 1 | -1 } {
  const sign = ms < 0 ? -1 : 1;
  const abs = Math.abs(ms);
  const totalMinutes = Math.floor(abs / 60000);
  return {
    h: Math.floor(totalMinutes / 60),
    m: totalMinutes % 60,
    sign,
  };
}

export function formatClock(date: Date): string {
  const h = date.getHours().toString().padStart(2, '0');
  const m = date.getMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
}

export function formatDuration(ms: number): string {
  const { h, m, sign } = formatHM(ms);
  const prefix = sign < 0 ? '-' : '';
  if (h === 0) return `${prefix}${m}분`;
  return `${prefix}${h}:${m.toString().padStart(2, '0')}`;
}

export const DEFAULT_LOCATION = {
  lat: 37.5665,
  lon: 126.978,
  name: '서울 (기본값)',
};

export type Checkpoint = {
  altitude: number;
  timestamp: number;
  label?: string;
};

const KM_PER_HOUR = 5;
const M_PER_HOUR_ASCENT = 600;
const DESCENT_RATIO = 0.65;
const SAFETY_BUFFER_MIN = 20;

export function ascentTime(distanceKm: number, altitudeGainM: number): number {
  const distanceHours = distanceKm / KM_PER_HOUR;
  const ascentHours = Math.max(0, altitudeGainM) / M_PER_HOUR_ASCENT;
  return (distanceHours + ascentHours) * 60 * 60 * 1000;
}

export function descentTime(distanceKm: number, altitudeDropM: number): number {
  const ascent = ascentTime(distanceKm, altitudeDropM);
  return ascent * DESCENT_RATIO;
}

export function safeDescent(distanceKm: number, altitudeDropM: number): number {
  return descentTime(distanceKm, altitudeDropM) + SAFETY_BUFFER_MIN * 60 * 1000;
}

export function userPace(checkpoints: Checkpoint[]): {
  metersPerMinute: number | null;
  confidence: 'none' | 'low' | 'medium' | 'high';
} {
  if (checkpoints.length < 2) {
    return { metersPerMinute: null, confidence: 'none' };
  }

  let totalAltDelta = 0;
  let totalTimeMs = 0;
  for (let i = 1; i < checkpoints.length; i++) {
    const prev = checkpoints[i - 1];
    const cur = checkpoints[i];
    const altDelta = Math.abs(cur.altitude - prev.altitude);
    const timeDelta = cur.timestamp - prev.timestamp;
    if (timeDelta <= 0) continue;
    totalAltDelta += altDelta;
    totalTimeMs += timeDelta;
  }

  if (totalTimeMs === 0) return { metersPerMinute: null, confidence: 'none' };

  const mpm = totalAltDelta / (totalTimeMs / 60000);
  const confidence: 'low' | 'medium' | 'high' =
    checkpoints.length >= 5 ? 'high' : checkpoints.length >= 3 ? 'medium' : 'low';
  return { metersPerMinute: mpm, confidence };
}

export function estimateDescent(
  currentAltitude: number,
  trailheadAltitude: number,
  checkpoints: Checkpoint[],
): { ms: number; source: 'naismith' | 'pace' } {
  const drop = currentAltitude - trailheadAltitude;
  const pace = userPace(checkpoints);
  if (drop <= 0) return { ms: 0, source: 'naismith' };

  if (pace.metersPerMinute && pace.confidence !== 'none' && pace.confidence !== 'low') {
    const descentMpm = pace.metersPerMinute * 1.2;
    const minutes = drop / descentMpm;
    return { ms: minutes * 60 * 1000, source: 'pace' };
  }

  const estimatedDistanceKm = drop / 200;
  return { ms: descentTime(estimatedDistanceKm, drop), source: 'naismith' };
}

export function recommendedDescentStart(
  sunset: Date,
  currentAltitude: number,
  trailheadAltitude: number,
  checkpoints: Checkpoint[],
): Date {
  const { ms } = estimateDescent(currentAltitude, trailheadAltitude, checkpoints);
  const bufferMs = SAFETY_BUFFER_MIN * 60 * 1000;
  return new Date(sunset.getTime() - ms - bufferMs);
}

import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { Barometer } from 'expo-sensors';
import type { PressureSample } from './zambretti';

export type BarometerStatus = 'unknown' | 'available' | 'unavailable' | 'mocked';

const MAX_SAMPLES = 96;

export function useBarometer() {
  const [pressure, setPressure] = useState<number | null>(null);
  const [status, setStatus] = useState<BarometerStatus>('unknown');
  const [samples, setSamples] = useState<PressureSample[]>([]);
  const lastStoreRef = useRef(0);

  useEffect(() => {
    let subscription: { remove(): void } | null = null;
    let mockInterval: ReturnType<typeof setInterval> | null = null;

    (async () => {
      try {
        const available = await Barometer.isAvailableAsync();
        if (!available) {
          setStatus('mocked');
          startMock();
          return;
        }
        setStatus('available');
        Barometer.setUpdateInterval(2000);
        subscription = Barometer.addListener((reading) => {
          const p = reading.pressure;
          if (typeof p === 'number' && p > 800 && p < 1100) {
            setPressure(p);
            maybeStore(p);
          }
        });
      } catch {
        setStatus('mocked');
        startMock();
      }
    })();

    function startMock() {
      const base = 1013.0;
      const driftPerHour = Platform.select({ ios: -0.4, default: -0.6 }) as number;
      const t0 = Date.now();
      const tick = () => {
        const elapsedH = (Date.now() - t0) / 3600000;
        const noise = (Math.random() - 0.5) * 0.4;
        const p = base + driftPerHour * elapsedH + noise;
        setPressure(p);
        maybeStore(p);
      };
      tick();
      mockInterval = setInterval(tick, 4000);
    }

    function maybeStore(p: number) {
      const now = Date.now();
      if (now - lastStoreRef.current < 15000) return;
      lastStoreRef.current = now;
      setSamples((prev) => {
        const next = [...prev, { pressure: p, timestamp: now }];
        if (next.length > MAX_SAMPLES) next.shift();
        return next;
      });
    }

    return () => {
      subscription?.remove();
      if (mockInterval) clearInterval(mockInterval);
    };
  }, []);

  return { pressure, status, samples };
}

export function seedMockHistory(now: number = Date.now()): PressureSample[] {
  const samples: PressureSample[] = [];
  const hoursBack = 6;
  const interval = 15 * 60 * 1000;
  for (let i = (hoursBack * 60 * 60 * 1000) / interval; i >= 0; i--) {
    const t = now - i * interval;
    const elapsedH = i * (interval / 3600000);
    const p = 1013.0 - 0.4 * (hoursBack - elapsedH) + (Math.random() - 0.5) * 0.3;
    samples.push({ pressure: p, timestamp: t });
  }
  return samples;
}

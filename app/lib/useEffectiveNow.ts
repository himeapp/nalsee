import { useEffect, useState } from 'react';
import { useStore } from './store';

export function useEffectiveNow(refreshMs: number = 30 * 1000): Date {
  const { state } = useStore();
  const offset = state.qa.timeOffsetMs;
  const [now, setNow] = useState(() => new Date(Date.now() + offset));

  useEffect(() => {
    setNow(new Date(Date.now() + offset));
    const id = setInterval(() => setNow(new Date(Date.now() + offset)), refreshMs);
    return () => clearInterval(id);
  }, [offset, refreshMs]);

  return now;
}

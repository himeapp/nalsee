import { useEffect, useState } from 'react';
import { useStore } from './store';
import { useEffectiveNow } from './useEffectiveNow';

export function useNightMode(): boolean {
  const { sun } = useStore();
  const now = useEffectiveNow(60 * 1000);
  const [isNight, setIsNight] = useState(false);

  useEffect(() => {
    const afterDusk = now.getTime() > sun.dusk.getTime();
    const beforeDawn = now.getTime() < sun.dawn.getTime();
    setIsNight(afterDusk || beforeDawn);
  }, [sun.dusk, sun.dawn, now]);

  return isNight;
}

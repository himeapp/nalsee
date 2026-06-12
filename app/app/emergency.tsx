import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as Battery from 'expo-battery';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Colors, Spacing, Type } from '@/constants/theme';
import { formatClock } from '@/lib/astronomy';
import { delta3Hours } from '@/lib/zambretti';
import { useStore } from '@/lib/store';
import { useEffectiveNow } from '@/lib/useEffectiveNow';

type Cell = { value: React.ReactNode; label: string; highlight?: boolean };

export default function Emergency() {
  const { state, sun } = useStore();
  const [battery, setBattery] = useState<number | null>(null);
  const now = useEffectiveNow();

  useEffect(() => {
    let mounted = true;
    if (state.qa.batteryOverride == null) {
      Battery.getBatteryLevelAsync()
        .then((level) => {
          if (mounted) setBattery(level);
        })
        .catch(() => {});
    }
    return () => {
      mounted = false;
    };
  }, [state.qa.batteryOverride]);

  const lastCp = state.checkpoints.at(-1);
  const altitude = Math.round(state.currentAltitude ?? state.trailheadAltitude ?? 0);
  const delta = delta3Hours(state.pressureSamples, now.getTime());
  const lastPressure = state.livePressure ?? state.pressureSamples.at(-1)?.pressure;
  const effectiveBattery = state.qa.batteryOverride ?? battery;
  const batteryPct = effectiveBattery != null ? Math.round(effectiveBattery * 100) : null;

  const cells: Cell[] = [
    { value: <Text>{altitude}<Text style={styles.unit}> m</Text></Text>, label: '현재 고도', highlight: true },
    { value: formatClock(now), label: '현재 시각' },
    {
      value: (
        <Text style={styles.smallVal}>
          {lastCp?.label ?? '시작점'}
        </Text>
      ),
      label: '마지막 위치',
    },
    {
      value: lastCp ? formatClock(new Date(lastCp.timestamp)) : '--:--',
      label: '확인 시각',
    },
    { value: batteryPct != null ? `${batteryPct}%` : '--', label: '배터리' },
    {
      value: state.startedAt ? formatClock(new Date(state.startedAt)) : '--:--',
      label: '산행 시작',
    },
    {
      value: (
        <Text style={styles.smallVal}>
          {lastPressure ? `${lastPressure.toFixed(0)} hPa` : '--'}
          {delta != null ? `\n${delta >= 0 ? '↑' : '↓'} ${Math.abs(delta).toFixed(1)}` : ''}
        </Text>
      ),
      label: '기압 / 3h',
    },
    { value: formatClock(sun.sunset), label: '일몰' },
  ];

  return (
    <Screen variant="dark">
      <Text style={styles.head}>⚠ 응급 정보</Text>

      <View style={styles.grid}>
        {cells.map((c, i) => (
          <View key={i} style={styles.cell}>
            <Text style={[styles.value, c.highlight ? { color: Colors.orange } : null]}>
              {c.value}
            </Text>
            <Text style={styles.label}>{c.label}</Text>
          </View>
        ))}
      </View>

      <View style={{ flex: 1 }} />

      <Button label="메인으로" variant="invert" onPress={() => router.replace('/main')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: {
    ...Type.micro,
    color: Colors.orange,
    marginBottom: Spacing.lg,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '50%',
    paddingVertical: 14,
    paddingRight: 12,
  },
  value: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.white,
    lineHeight: 30,
  },
  smallVal: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.white,
    lineHeight: 22,
  },
  unit: { fontSize: 14, fontWeight: '700' },
  label: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: Colors.gray400,
    marginTop: 6,
  },
});

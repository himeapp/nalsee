import { StyleSheet, View } from 'react-native';
import Svg, { Polyline, Line } from 'react-native-svg';
import { Colors } from '@/constants/theme';
import type { PressureSample } from '@/lib/zambretti';

type Props = {
  samples: PressureSample[];
  width?: number;
  height?: number;
  variant?: 'light' | 'night';
};

export function PressureGraph({ samples, width = 280, height = 64, variant = 'light' }: Props) {
  if (samples.length < 2) {
    return <View style={[styles.empty, { width, height }]} />;
  }

  const stroke = variant === 'night' ? Colors.red : Colors.black;
  const baseline = variant === 'night' ? Colors.red : Colors.gray300;

  const recent = samples.slice(-48);
  const pressures = recent.map((s) => s.pressure);
  const min = Math.min(...pressures);
  const max = Math.max(...pressures);
  const range = Math.max(0.5, max - min);
  const padX = 4;
  const padY = 8;
  const w = width - padX * 2;
  const h = height - padY * 2;

  const points = recent.map((s, i) => {
    const x = padX + (i / (recent.length - 1)) * w;
    const y = padY + (1 - (s.pressure - min) / range) * h;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        <Line
          x1={0}
          x2={width}
          y1={height - padY}
          y2={height - padY}
          stroke={baseline}
          strokeWidth={1}
          strokeDasharray="2 3"
        />
        <Polyline
          points={points.join(' ')}
          fill="none"
          stroke={stroke}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    backgroundColor: 'transparent',
  },
});

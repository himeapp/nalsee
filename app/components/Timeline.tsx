import { StyleSheet, View } from 'react-native';
import { Colors } from '@/constants/theme';

type Props = {
  fraction: number;
  markerFraction?: number;
  level?: 'good' | 'caution' | 'danger';
  variant?: 'light' | 'night';
};

export function Timeline({ fraction, markerFraction, level = 'good', variant = 'light' }: Props) {
  const fill =
    level === 'danger' ? Colors.red : level === 'caution' ? Colors.yellow : Colors.green;
  const trackBorder = variant === 'night' ? Colors.red : Colors.black;
  const trackBg = variant === 'night' ? '#1a1a1a' : Colors.gray100;
  const markerColor = variant === 'night' ? Colors.red : Colors.black;

  const f = Math.max(0, Math.min(1, fraction));
  return (
    <View style={[styles.track, { backgroundColor: trackBg, borderColor: trackBorder }]}>
      <View style={[styles.fill, { width: `${f * 100}%`, backgroundColor: fill }]} />
      {markerFraction != null ? (
        <View
          style={[
            styles.marker,
            {
              left: `${Math.max(0, Math.min(1, markerFraction)) * 100}%`,
              backgroundColor: markerColor,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 14,
    borderWidth: 2,
    marginTop: 12,
    position: 'relative',
  },
  fill: { height: '100%' },
  marker: {
    position: 'absolute',
    top: -6,
    width: 4,
    height: 22,
  },
});

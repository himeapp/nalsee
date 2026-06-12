import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/theme';

type Variant = 'primary' | 'orange' | 'outline' | 'invert';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  icon?: string;
};

export function Button({ label, onPress, variant = 'primary', icon }: Props) {
  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress?.();
  };

  const bg =
    variant === 'orange' ? Colors.orange
      : variant === 'outline' ? 'transparent'
      : variant === 'invert' ? Colors.white
      : Colors.black;

  const fg =
    variant === 'outline' ? Colors.black
      : variant === 'invert' ? Colors.black
      : Colors.white;

  const border = variant === 'outline' ? Colors.black : 'transparent';

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, borderColor: border, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <View style={styles.row}>
        {icon ? <Text style={[styles.icon, { color: fg }]}>{icon}</Text> : null}
        <Text style={[styles.label, { color: fg }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 64,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { fontSize: 20 },
  label: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
});

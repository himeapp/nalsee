import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Colors, Spacing, Type } from '@/constants/theme';
import { useStore } from '@/lib/store';

export default function ManualAltitude() {
  const { initial } = useLocalSearchParams<{ initial?: string }>();
  const { state, dispatch } = useStore();
  const start = initial ? parseInt(initial, 10) : 500;
  const [value, setValue] = useState(Number.isFinite(start) ? start : 500);

  const adjust = (delta: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setValue((v) => Math.max(0, Math.min(3000, v + delta)));
  };

  const confirm = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    dispatch({
      type: 'CALIBRATE',
      altitude: value,
      pressure: state.livePressure,
      label: '수동 입력',
    });
    router.replace('/main');
  };

  return (
    <Screen variant="light">
      <Text style={styles.tinyHead}>고도 직접 입력</Text>

      <View style={styles.spacer} />

      <View style={styles.valueRow}>
        <Text style={styles.value}>
          {value}
          <Text style={styles.unit}> m</Text>
        </Text>
      </View>

      <View style={styles.steppers}>
        <StepperButton label="−100" onPress={() => adjust(-100)} />
        <StepperButton label="−10" onPress={() => adjust(-10)} />
        <StepperButton label="−1" onPress={() => adjust(-1)} />
      </View>
      <View style={[styles.steppers, { marginTop: 8 }]}>
        <StepperButton label="+1" onPress={() => adjust(1)} />
        <StepperButton label="+10" onPress={() => adjust(10)} />
        <StepperButton label="+100" onPress={() => adjust(100)} />
      </View>

      <View style={styles.spacer} />

      <Button label="확인" variant="orange" onPress={confirm} />
      <View style={{ height: Spacing.sm }} />
      <Button label="취소" variant="outline" onPress={() => router.back()} />
    </Screen>
  );
}

function StepperButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.stepper, pressed && { opacity: 0.6 }]}>
      <Text style={styles.stepperLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tinyHead: { ...Type.micro, color: Colors.orange, marginBottom: Spacing.sm },
  valueRow: { alignItems: 'center', marginBottom: Spacing.lg },
  value: {
    fontSize: 110,
    fontWeight: '900',
    color: Colors.black,
    letterSpacing: -3,
  },
  unit: { fontSize: 32, fontWeight: '700' },
  steppers: { flexDirection: 'row', gap: 8 },
  stepper: {
    flex: 1,
    paddingVertical: 22,
    borderWidth: 3,
    borderColor: Colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperLabel: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.black,
  },
  spacer: { flex: 1 },
});

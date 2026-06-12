import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Colors, Spacing, Type } from '@/constants/theme';
import { useStore } from '@/lib/store';

export default function VoiceCorrect() {
  const { altitude } = useLocalSearchParams<{ altitude?: string }>();
  const { state, dispatch } = useStore();
  const [recognized, setRecognized] = useState<number | null>(null);
  const [phase, setPhase] = useState<'idle' | 'listening' | 'done'>('idle');

  useEffect(() => {
    if (phase !== 'listening') return;
    const tick = setTimeout(() => {
      const original = altitude ? parseInt(altitude, 10) : 850;
      const corrected = original + (Math.floor(Math.random() * 21) - 10);
      setRecognized(corrected);
      setPhase('done');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }, 2500);
    return () => clearTimeout(tick);
  }, [phase, altitude]);

  const startListening = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setRecognized(null);
    setPhase('listening');
  };

  const confirm = () => {
    if (recognized == null) return;
    dispatch({
      type: 'CALIBRATE',
      altitude: recognized,
      pressure: state.livePressure,
      label: '음성 보정',
    });
    router.replace('/main');
  };

  return (
    <Screen variant="dark">
      <Text style={[styles.tinyHead, { color: Colors.gray300 }]}>음성 수정</Text>

      <View style={styles.center}>
        <Svg width={100} height={100} viewBox="0 0 64 64" fill="none" stroke={Colors.orange} strokeWidth={4} strokeLinecap="round">
          <Rect x={24} y={8} width={16} height={32} rx={8} />
          <Path d="M 16 32 Q 16 48 32 48 Q 48 48 48 32" />
          <Line x1={32} y1={48} x2={32} y2={60} />
          <Line x1={22} y1={60} x2={42} y2={60} />
        </Svg>

        <Text style={styles.title}>
          {phase === 'idle' && '탭하여 말하기'}
          {phase === 'listening' && '듣고 있어요'}
          {phase === 'done' && '이렇게 들었어요'}
        </Text>

        {phase === 'listening' && <Waveform />}

        {phase === 'done' && recognized != null && (
          <Text style={styles.result}>
            {recognized}
            <Text style={styles.unit}> m</Text>
          </Text>
        )}

        {phase === 'idle' && (
          <Pressable onPress={startListening} style={styles.tap}>
            <Text style={styles.tapText}>탭하기</Text>
          </Pressable>
        )}

        {phase === 'done' && (
          <Text style={styles.spoken}>예: &ldquo;팔백오십삼&rdquo;</Text>
        )}
      </View>

      {phase === 'done' && recognized != null && (
        <>
          <View style={styles.row}>
            <View style={styles.flex}>
              <Button label="🎤 다시" variant="invert" onPress={startListening} />
            </View>
            <View style={{ width: 8 }} />
            <View style={styles.flex}>
              <Button label="확인" variant="orange" onPress={confirm} />
            </View>
          </View>
        </>
      )}

      {phase !== 'done' && (
        <Button label="취소" variant="invert" onPress={() => router.back()} />
      )}

      <Text style={styles.stub}>
        ※ 오프라인 음성 인식은 dev build에서 동작 (현재 mock)
      </Text>
    </Screen>
  );
}

function Waveform() {
  const heights = [16, 32, 48, 36, 52, 24, 40, 20, 36];
  const anims = useRef(heights.map(() => new Animated.Value(0.4))).current;

  useEffect(() => {
    const loops = anims.map((a, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(a, {
            toValue: 1,
            duration: 400 + i * 70,
            useNativeDriver: false,
          }),
          Animated.timing(a, {
            toValue: 0.3,
            duration: 400 + i * 70,
            useNativeDriver: false,
          }),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [anims]);

  return (
    <View style={styles.wave}>
      {heights.map((h, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bar,
            {
              height: anims[i].interpolate({
                inputRange: [0, 1],
                outputRange: [h * 0.4, h],
              }),
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tinyHead: { ...Type.micro, marginBottom: Spacing.sm },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  title: { ...Type.med, color: Colors.white },
  result: { fontSize: 84, fontWeight: '900', color: Colors.white, letterSpacing: -2 },
  unit: { fontSize: 28, fontWeight: '700' },
  spoken: { ...Type.small, color: Colors.gray400 },
  tap: {
    paddingHorizontal: 32,
    paddingVertical: 20,
    borderWidth: 3,
    borderColor: Colors.orange,
  },
  tapText: { ...Type.med, color: Colors.orange, fontSize: 20 },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 60 },
  bar: { width: 6, borderRadius: 3, backgroundColor: Colors.orange },
  row: { flexDirection: 'row', marginBottom: Spacing.sm },
  flex: { flex: 1 },
  stub: {
    ...Type.micro,
    color: Colors.gray500,
    textAlign: 'center',
    marginTop: 12,
  },
});

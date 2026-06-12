import { router } from 'expo-router';
import { useEffect } from 'react';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { Colors, Spacing, Type } from '@/constants/theme';
import { useStore } from '@/lib/store';

export default function ModeSelect() {
  const { state, dispatch } = useStore();

  useEffect(() => {
    if (state.hydrated && state.mode != null && state.checkpoints.length > 0) {
      router.replace('/main');
    }
  }, [state.hydrated, state.mode, state.checkpoints.length]);

  const go = (mode: 'day' | 'through') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    dispatch({ type: 'SET_MODE', mode });
    router.push('/calibrate');
  };

  return (
    <Screen variant="light">
      <Text style={styles.tinyHead}>산행 시작</Text>
      <Text style={styles.question}>어떤 산행인가요?</Text>

      <Pressable onPress={() => go('day')} style={styles.card}>
        <Text style={styles.cardTitle}>당일</Text>
        <Text style={styles.cardSub}>하산 시각 중심</Text>
      </Pressable>

      <Pressable onPress={() => go('through')} style={[styles.card, styles.cardLast]}>
        <Text style={styles.cardTitle}>종주</Text>
        <Text style={styles.cardSub}>스테이지·다일 계획</Text>
      </Pressable>

      <View style={styles.spacer} />
      <Text style={styles.footnote}>설정은 언제든 변경 가능</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tinyHead: {
    ...Type.micro,
    color: Colors.orange,
    marginBottom: Spacing.md,
  },
  question: {
    ...Type.med,
    color: Colors.black,
    marginBottom: Spacing.lg,
  },
  card: {
    paddingVertical: 32,
    borderBottomWidth: 3,
    borderBottomColor: Colors.black,
  },
  cardLast: {
    borderBottomWidth: 0,
  },
  cardTitle: {
    ...Type.huge,
    color: Colors.black,
  },
  cardSub: {
    ...Type.small,
    color: Colors.gray500,
    marginTop: 8,
  },
  spacer: { flex: 1 },
  footnote: {
    ...Type.micro,
    color: Colors.gray500,
    textAlign: 'center',
  },
});

import { router } from 'expo-router';
import { useMemo } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Screen } from '@/components/Screen';
import { Colors, Spacing, Type } from '@/constants/theme';
import { findNextPending, sortedScenarios, startWalkthroughAt } from '@/lib/qa-runner';
import { QA_CATEGORY_LABELS, type QaScenario } from '@/lib/qa-scenarios-data';
import { clearQaResultsStorage, useStore } from '@/lib/store';

export default function QaResults() {
  const { state, dispatch } = useStore();
  const results = state.qa.results;

  const grouped = useMemo(() => {
    const scenarios = sortedScenarios();
    const byCategory = new Map<string, QaScenario[]>();
    for (const s of scenarios) {
      if (!byCategory.has(s.category)) byCategory.set(s.category, []);
      byCategory.get(s.category)!.push(s);
    }
    return Array.from(byCategory.entries());
  }, []);

  const total = sortedScenarios().length;
  const counts = {
    pass: Object.values(results).filter((r) => r.status === 'pass').length,
    fail: Object.values(results).filter((r) => r.status === 'fail').length,
    skip: Object.values(results).filter((r) => r.status === 'skip').length,
  };
  const pending = total - counts.pass - counts.fail - counts.skip;

  const startNext = () => {
    const next = findNextPending(results, null);
    if (next) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      startWalkthroughAt(next, dispatch);
    } else {
      Alert.alert('완료', '모든 시나리오에 결과가 기록되어 있어요. 재실행하려면 결과 초기화 후 다시 시작하세요.');
    }
  };

  const restartScenario = (s: QaScenario) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    startWalkthroughAt(s, dispatch);
  };

  const restartFailedOnly = () => {
    const failed = sortedScenarios().filter((s) => results[s.id]?.status === 'fail');
    if (failed.length === 0) {
      Alert.alert('실패 없음', '재실행할 실패 시나리오가 없습니다.');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const next: Record<string, undefined> = {};
    for (const f of failed) next[f.id] = undefined;
    for (const f of failed) {
      delete (results as Record<string, unknown>)[f.id];
    }
    startWalkthroughAt(failed[0], dispatch);
  };

  const reset = () => {
    Alert.alert('결과 초기화', '모든 QA 결과를 지웁니다.', [
      { text: '취소', style: 'cancel' },
      {
        text: '초기화',
        style: 'destructive',
        onPress: async () => {
          dispatch({ type: 'CLEAR_QA_RESULTS' });
          await clearQaResultsStorage();
        },
      },
    ]);
  };

  return (
    <Screen variant="light">
      <View style={styles.headerRow}>
        <Text style={styles.title}>QA 결과</Text>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.close}>닫기</Text>
        </Pressable>
      </View>

      <View style={styles.statsRow}>
        <Stat n={counts.pass} label="통과" color={Colors.green} />
        <Stat n={counts.fail} label="실패" color={Colors.red} />
        <Stat n={counts.skip} label="건너뜀" color={Colors.gray500} />
        <Stat n={pending} label="미실행" color={Colors.orange} />
      </View>

      <View style={styles.actions}>
        <Pressable style={[styles.action, styles.actionPrimary]} onPress={startNext}>
          <Text style={styles.actionTextPrimary}>
            {pending > 0 ? '미실행부터 이어서' : '재실행 시작'}
          </Text>
        </Pressable>
        <Pressable style={styles.action} onPress={restartFailedOnly}>
          <Text style={styles.actionText}>실패만 재실행</Text>
        </Pressable>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
        {grouped.map(([cat, items]) => (
          <View key={cat} style={styles.group}>
            <Text style={styles.groupTitle}>
              {cat}. {QA_CATEGORY_LABELS[cat as keyof typeof QA_CATEGORY_LABELS]}
            </Text>
            {items.map((s) => {
              const r = results[s.id];
              return (
                <Pressable key={s.id} style={styles.row} onPress={() => restartScenario(s)}>
                  <StatusDot status={r?.status} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>
                      <Text style={styles.rowId}>{s.id}</Text> {s.title}
                    </Text>
                    {r?.note ? <Text style={styles.rowNote}>{r.note}</Text> : null}
                  </View>
                  <Text style={styles.prio}>{s.priority}</Text>
                </Pressable>
              );
            })}
          </View>
        ))}

        <Pressable style={styles.resetBtn} onPress={reset}>
          <Text style={styles.resetText}>모든 결과 초기화</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

function Stat({ n, label, color }: { n: number; label: string; color: string }) {
  return (
    <View style={[styles.stat, { borderColor: color }]}>
      <Text style={[styles.statN, { color }]}>{n}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function StatusDot({ status }: { status?: 'pass' | 'fail' | 'skip' }) {
  const map: Record<string, { bg: string; fg: string; ch: string }> = {
    pass: { bg: Colors.green, fg: Colors.white, ch: '✓' },
    fail: { bg: Colors.red, fg: Colors.white, ch: '✗' },
    skip: { bg: Colors.gray400, fg: Colors.white, ch: '–' },
  };
  if (!status) {
    return (
      <View style={[styles.dot, { borderWidth: 2, borderColor: Colors.gray300, backgroundColor: 'transparent' }]} />
    );
  }
  const s = map[status];
  return (
    <View style={[styles.dot, { backgroundColor: s.bg }]}>
      <Text style={[styles.dotText, { color: s.fg }]}>{s.ch}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  title: { ...Type.med, color: Colors.black },
  close: { ...Type.small, color: Colors.orange, textDecorationLine: 'underline' },

  statsRow: { flexDirection: 'row', gap: 8, marginBottom: Spacing.md },
  stat: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 3,
  },
  statN: { fontSize: 28, fontWeight: '900' },
  statLabel: { ...Type.micro, color: Colors.black, marginTop: 4 },

  actions: { flexDirection: 'row', gap: 8, marginBottom: Spacing.md },
  action: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: Colors.black,
  },
  actionPrimary: { backgroundColor: Colors.orange, borderColor: Colors.orange },
  actionText: { fontSize: 14, fontWeight: '900', color: Colors.black },
  actionTextPrimary: { fontSize: 14, fontWeight: '900', color: Colors.white },

  group: { marginBottom: Spacing.lg },
  groupTitle: {
    ...Type.micro,
    color: Colors.gray500,
    marginBottom: 8,
    paddingBottom: 4,
    borderBottomWidth: 2,
    borderBottomColor: Colors.black,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  dot: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotText: { fontSize: 18, fontWeight: '900' },
  rowTitle: { ...Type.small, color: Colors.black, fontWeight: '700' },
  rowId: { color: Colors.orange, fontWeight: '900' },
  rowNote: { ...Type.micro, color: Colors.gray500, marginTop: 4 },
  prio: { fontSize: 10, fontWeight: '900', color: Colors.gray500 },

  resetBtn: {
    paddingVertical: 16,
    borderWidth: 3,
    borderColor: Colors.red,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  resetText: { ...Type.small, color: Colors.red, fontWeight: '900' },
});

import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Screen } from '@/components/Screen';
import { Colors, Spacing, Type } from '@/constants/theme';
import { runAllAssertions, summarize, type AssertionResult } from '@/lib/auto-assertions';

export default function QaAuto() {
  const [results, setResults] = useState<AssertionResult[] | null>(null);
  const [running, setRunning] = useState(false);

  const groups = useMemo(() => {
    if (!results) return [];
    const map = new Map<string, AssertionResult[]>();
    for (const r of results) {
      if (!map.has(r.group)) map.set(r.group, []);
      map.get(r.group)!.push(r);
    }
    return Array.from(map.entries());
  }, [results]);

  const summary = results ? summarize(results) : null;

  const run = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setRunning(true);
    setTimeout(() => {
      const r = runAllAssertions();
      setResults(r);
      setRunning(false);
      const s = summarize(r);
      if (s.failed === 0) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
    }, 50);
  };

  return (
    <Screen variant="light">
      <View style={styles.headerRow}>
        <Text style={styles.title}>자동 검증</Text>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.close}>닫기</Text>
        </Pressable>
      </View>

      <Text style={styles.help}>
        알고리즘·계산·패턴 매처를 한 번에 검증. 눈이 필요한 시나리오는 워크스루로.
      </Text>

      {!results ? (
        <>
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <Text style={styles.placeholder}>아직 실행 안 함</Text>
          </View>
          <Pressable style={styles.runBtn} onPress={run} disabled={running}>
            <Text style={styles.runBtnText}>{running ? '실행 중…' : '자동 검증 실행'}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <View
            style={[
              styles.summary,
              summary && summary.failed === 0 ? styles.summaryPass : styles.summaryFail,
            ]}
          >
            <Text style={styles.summaryNum}>
              {summary?.passed} / {summary?.total}
            </Text>
            <Text style={styles.summaryLabel}>
              {summary && summary.failed === 0 ? '모두 통과' : `${summary?.failed}개 실패`}
            </Text>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
            {groups.map(([group, items]) => {
              const groupPassed = items.filter((i) => i.passed).length;
              return (
                <View key={group} style={styles.group}>
                  <View style={styles.groupHead}>
                    <Text style={styles.groupTitle}>{group}</Text>
                    <Text style={styles.groupCount}>
                      {groupPassed} / {items.length}
                    </Text>
                  </View>
                  {items.map((r) => (
                    <View key={r.id} style={styles.item}>
                      <Text style={[styles.itemIcon, r.passed ? styles.passIcon : styles.failIcon]}>
                        {r.passed ? '✓' : '✗'}
                      </Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.itemText, !r.passed && { color: Colors.red }]}>
                          {r.description}
                        </Text>
                        {r.error ? <Text style={styles.itemError}>오류: {r.error}</Text> : null}
                        {!r.passed && r.expected ? (
                          <Text style={styles.itemDelta}>
                            기대: {r.expected} / 실제: {r.actual}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  ))}
                </View>
              );
            })}
          </ScrollView>

          <Pressable style={styles.runBtn} onPress={run}>
            <Text style={styles.runBtnText}>재실행</Text>
          </Pressable>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  title: { ...Type.med, color: Colors.black },
  close: { ...Type.small, color: Colors.orange, textDecorationLine: 'underline' },
  help: { ...Type.small, color: Colors.gray500, marginBottom: Spacing.md, lineHeight: 20 },

  placeholder: { ...Type.med, color: Colors.gray400 },

  summary: {
    padding: 20,
    alignItems: 'center',
    borderWidth: 3,
    marginBottom: Spacing.md,
  },
  summaryPass: { borderColor: Colors.green, backgroundColor: Colors.green },
  summaryFail: { borderColor: Colors.red, backgroundColor: Colors.red },
  summaryNum: { fontSize: 52, fontWeight: '900', color: Colors.white, letterSpacing: -2 },
  summaryLabel: { ...Type.med, color: Colors.white, fontSize: 18, marginTop: 4 },

  group: { marginBottom: Spacing.md },
  groupHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 2,
    borderBottomColor: Colors.black,
  },
  groupTitle: { ...Type.small, fontWeight: '900', color: Colors.black },
  groupCount: { ...Type.small, color: Colors.gray500 },

  item: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  itemIcon: { fontSize: 18, fontWeight: '900', width: 20 },
  passIcon: { color: Colors.green },
  failIcon: { color: Colors.red },
  itemText: { ...Type.small, color: Colors.black, lineHeight: 18 },
  itemError: { ...Type.micro, color: Colors.red, marginTop: 4 },
  itemDelta: { ...Type.micro, color: Colors.gray500, marginTop: 4 },

  runBtn: {
    backgroundColor: Colors.orange,
    paddingVertical: 20,
    alignItems: 'center',
  },
  runBtnText: { fontSize: 18, fontWeight: '900', color: Colors.white },
});

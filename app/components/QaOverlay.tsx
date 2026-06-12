import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Colors, Type } from '@/constants/theme';
import { findNextPending, startWalkthroughAt } from '@/lib/qa-runner';
import { getScenarioById, QA_CATEGORY_LABELS } from '@/lib/qa-scenarios-data';
import { useStore } from '@/lib/store';

export function QaOverlay() {
  const { state, dispatch } = useStore();
  const [collapsed, setCollapsed] = useState(false);
  const [note, setNote] = useState('');
  const scenarioId = state.qa.walkthroughScenarioId;

  if (!scenarioId) return null;
  const scenario = getScenarioById(scenarioId);
  if (!scenario) return null;

  const total = Object.keys(state.qa.results).length;
  const passed = Object.values(state.qa.results).filter((r) => r.status === 'pass').length;

  const advance = (status: 'pass' | 'fail' | 'skip') => {
    Haptics.impactAsync(
      status === 'pass'
        ? Haptics.ImpactFeedbackStyle.Medium
        : Haptics.ImpactFeedbackStyle.Light,
    );
    dispatch({
      type: 'MARK_SCENARIO',
      scenarioId: scenario.id,
      status,
      note: note.trim() || undefined,
    });
    setNote('');
    const next = findNextPending(
      { ...state.qa.results, [scenario.id]: { status } },
      scenario.id,
    );
    if (next) {
      startWalkthroughAt(next, dispatch);
    } else {
      dispatch({ type: 'END_WALKTHROUGH' });
      setTimeout(() => {
        import('expo-router').then((m) => m.router.replace('/qa-results' as never));
      }, 100);
    }
  };

  const exit = () => {
    dispatch({ type: 'END_WALKTHROUGH' });
  };

  if (collapsed) {
    return (
      <Pressable style={styles.collapsed} onPress={() => setCollapsed(false)}>
        <Text style={styles.collapsedText}>QA · {scenario.id}</Text>
        <Text style={styles.collapsedBadge}>{scenario.priority}</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.root} pointerEvents="box-none">
      <View style={styles.panel}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <View style={styles.headLine}>
              <Text style={styles.badge}>{scenario.priority}</Text>
              <Text style={styles.cat}>
                {scenario.category}. {QA_CATEGORY_LABELS[scenario.category]}
              </Text>
              <Text style={styles.progress}>
                통과 {passed} / 기록 {total}
              </Text>
            </View>
            <Text style={styles.title}>
              {scenario.id}. {scenario.title}
            </Text>
          </View>
          <Pressable onPress={() => setCollapsed(true)} hitSlop={10} style={styles.iconBtn}>
            <Text style={styles.iconText}>−</Text>
          </Pressable>
          <Pressable onPress={exit} hitSlop={10} style={styles.iconBtn}>
            <Text style={styles.iconText}>×</Text>
          </Pressable>
        </View>

        <ScrollView style={styles.checks} contentContainerStyle={{ paddingVertical: 4 }}>
          {scenario.checks.map((c, i) => (
            <Text key={i} style={styles.check}>
              ☐ {c}
            </Text>
          ))}
          {scenario.negativeChecks?.map((c, i) => (
            <Text key={`neg-${i}`} style={styles.checkNeg}>
              ✗ {c}
            </Text>
          ))}
          {scenario.hint ? <Text style={styles.hint}>💡 {scenario.hint}</Text> : null}
        </ScrollView>

        <View style={styles.btns}>
          <Pressable style={[styles.btn, styles.btnPass]} onPress={() => advance('pass')}>
            <Text style={styles.btnText}>통과</Text>
          </Pressable>
          <Pressable style={[styles.btn, styles.btnFail]} onPress={() => advance('fail')}>
            <Text style={styles.btnText}>실패</Text>
          </Pressable>
          <Pressable style={[styles.btn, styles.btnSkip]} onPress={() => advance('skip')}>
            <Text style={styles.btnTextDark}>건너뛰기</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  panel: {
    backgroundColor: Colors.white,
    borderWidth: 3,
    borderColor: Colors.orange,
    padding: 12,
    maxHeight: 360,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 8,
  },
  headLine: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  badge: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.white,
    backgroundColor: Colors.orange,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  cat: { ...Type.micro, color: Colors.gray500 },
  progress: { ...Type.micro, color: Colors.black },
  title: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.black,
    marginTop: 4,
  },
  iconBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.black,
  },
  iconText: { fontSize: 18, fontWeight: '900', color: Colors.black },

  checks: { maxHeight: 180 },
  check: { fontSize: 13, color: Colors.black, marginBottom: 4, fontWeight: '700' },
  checkNeg: { fontSize: 13, color: Colors.red, marginBottom: 4, fontWeight: '700' },
  hint: { ...Type.small, color: Colors.gray500, marginTop: 6, fontStyle: 'italic' },

  btns: { flexDirection: 'row', gap: 6, marginTop: 8 },
  btn: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 2,
  },
  btnPass: { backgroundColor: Colors.green, borderColor: Colors.green },
  btnFail: { backgroundColor: Colors.red, borderColor: Colors.red },
  btnSkip: { backgroundColor: Colors.white, borderColor: Colors.black },
  btnText: { fontSize: 16, fontWeight: '900', color: Colors.white },
  btnTextDark: { fontSize: 16, fontWeight: '900', color: Colors.black },

  collapsed: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    backgroundColor: Colors.orange,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: Colors.black,
  },
  collapsedText: { fontSize: 13, fontWeight: '900', color: Colors.white },
  collapsedBadge: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.orange,
    backgroundColor: Colors.white,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
});

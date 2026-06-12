import { router } from 'expo-router';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Colors, Spacing, Type } from '@/constants/theme';
import { clearPersisted } from '@/lib/persistence';
import { useStore } from '@/lib/store';

export default function Settings() {
  const { state, dispatch } = useStore();

  const reset = () => {
    Alert.alert(
      '산행 초기화',
      '현재 산행 데이터(체크포인트·기압 이력)를 모두 지웁니다. 진행하시겠습니까?',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '초기화',
          style: 'destructive',
          onPress: async () => {
            await clearPersisted();
            dispatch({ type: 'RESET' });
            router.replace('/');
          },
        },
      ],
    );
  };

  return (
    <Screen variant="light">
      <Text style={styles.tinyHead}>설정</Text>

      <Section title="현재 산행">
        <Row label="모드" value={state.mode === 'through' ? '종주' : state.mode === 'day' ? '당일' : '미설정'} />
        <Row label="시작점" value={state.trailheadName ?? '-'} />
        <Row
          label="시작 고도"
          value={state.trailheadAltitude != null ? `${state.trailheadAltitude} m` : '-'}
        />
        <Row label="체크포인트" value={`${state.checkpoints.length}개`} />
      </Section>

      <Section title="기압계">
        <Row label="상태" value={statusLabel(state.barometerStatus)} />
        <Row
          label="현재 기압"
          value={state.livePressure ? `${state.livePressure.toFixed(1)} hPa` : '-'}
        />
        <Row label="이력 샘플" value={`${state.pressureSamples.length}개`} />
      </Section>

      <Section title="위치">
        <Row label="기준" value={state.location.name} />
        <Row
          label="좌표"
          value={`${state.location.lat.toFixed(3)}, ${state.location.lon.toFixed(3)}`}
        />
      </Section>

      <View style={{ flex: 1 }} />

      <Button label="현재 산행 초기화" variant="outline" onPress={reset} />
      <View style={{ height: Spacing.sm }} />
      <Button label="메인으로" variant="primary" onPress={() => router.back()} />
    </Screen>
  );
}

function statusLabel(s: 'unknown' | 'available' | 'unavailable' | 'mocked'): string {
  if (s === 'available') return '실기기 센서 동작 중';
  if (s === 'mocked') return '시뮬레이션 데이터 (시뮬레이터)';
  if (s === 'unavailable') return '사용 불가';
  return '확인 중';
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tinyHead: { ...Type.micro, color: Colors.orange, marginBottom: Spacing.md },
  section: {
    paddingVertical: Spacing.sm,
    borderBottomWidth: 2,
    borderBottomColor: Colors.black,
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    ...Type.micro,
    color: Colors.gray500,
    marginBottom: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.gray500,
  },
  rowValue: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.black,
  },
});

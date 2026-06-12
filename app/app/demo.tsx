import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { StatusShape } from '@/components/StatusShape';
import { Colors, Spacing, Type } from '@/constants/theme';

type Row = { label: string; route: string; note: string };

const QA_ENTRY: Row[] = [
  { label: 'QA 도구 (시계·기압·시드)', route: '/qa', note: '시나리오 검증 컨트롤 패널' },
];

const SCENARIOS: Row[] = [
  { label: '메인 · 양호 (낮)', route: '/main?force=good', note: '안정 상태' },
  { label: '메인 · 주의 (낮)', route: '/main?force=caution', note: '기상 변화 가능' },
  { label: '메인 · 위험', route: '/main?force=danger', note: '전체 경고 화면' },
  { label: '메인 · 야간', route: '/main?night=1', note: '검정 + 적색' },
];

const FLOWS: Row[] = [
  { label: '모드 선택', route: '/', note: '시작 화면' },
  { label: '시작점 보정', route: '/calibrate', note: '캘리브레이션 옵션' },
  { label: '카메라', route: '/camera', note: '뷰파인더 (권한 필요)' },
  { label: 'OCR 결과', route: '/confirm-ocr?altitude=850', note: '인식 확인' },
  { label: '음성 수정', route: '/voice-correct?altitude=850', note: 'STT mock' },
  { label: '직접 입력', route: '/manual-altitude?initial=500', note: '글러브 친화 stepper' },
  { label: '응급 카드', route: '/emergency', note: '구조 요청용' },
  { label: '설정', route: '/settings', note: '센서 상태, 초기화' },
];

export default function Demo() {
  return (
    <Screen variant="light">
      <Text style={styles.tinyHead}>데모 / 모든 화면</Text>
      <Text style={styles.note}>각 시나리오를 디자인 확인용으로 직접 진입</Text>

      <View style={styles.shapeRow}>
        <View style={styles.shapeCell}>
          <StatusShape level="good" size={48} />
          <Text style={styles.shapeLabel}>양호</Text>
        </View>
        <View style={styles.shapeCell}>
          <StatusShape level="caution" size={48} />
          <Text style={styles.shapeLabel}>주의</Text>
        </View>
        <View style={styles.shapeCell}>
          <StatusShape level="danger" size={48} />
          <Text style={styles.shapeLabel}>위험</Text>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }}>
        <Text style={styles.section}>QA 컨트롤</Text>
        {QA_ENTRY.map((r) => (
          <RowItem key={r.route} row={r} accent />
        ))}

        <Text style={styles.section}>상태 강제 (메인 화면)</Text>
        {SCENARIOS.map((r) => (
          <RowItem key={r.route} row={r} accent />
        ))}

        <Text style={styles.section}>플로우 진입</Text>
        {FLOWS.map((r) => (
          <RowItem key={r.route} row={r} />
        ))}
      </ScrollView>
    </Screen>
  );
}

function RowItem({ row, accent = false }: { row: Row; accent?: boolean }) {
  return (
    <Pressable style={styles.row} onPress={() => router.push(row.route as never)}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowLabel, accent && { color: Colors.orange }]}>
          {row.label}
        </Text>
        <Text style={styles.rowNote}>{row.note}</Text>
      </View>
      <Text style={styles.arrow}>→</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tinyHead: { ...Type.micro, color: Colors.orange, marginBottom: Spacing.sm },
  note: { ...Type.small, color: Colors.gray500, marginBottom: Spacing.md },
  shapeRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: Spacing.md,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: Colors.black,
    marginBottom: Spacing.md,
  },
  shapeCell: { alignItems: 'center', gap: 8 },
  shapeLabel: { ...Type.small, color: Colors.black },
  section: {
    ...Type.micro,
    color: Colors.gray500,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  rowLabel: { ...Type.med, fontSize: 20, lineHeight: 24, color: Colors.black },
  rowNote: { ...Type.small, color: Colors.gray500, marginTop: 4 },
  arrow: { fontSize: 24, fontWeight: '900', color: Colors.orange },
});

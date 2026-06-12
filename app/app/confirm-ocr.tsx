import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Colors, Spacing, Type } from '@/constants/theme';
import { useStore } from '@/lib/store';

export default function ConfirmOcr() {
  const { altitude, uri, confidence, raw } = useLocalSearchParams<{
    altitude?: string;
    uri?: string;
    confidence?: string;
    raw?: string;
  }>();
  const { state, dispatch } = useStore();
  const parsed = altitude ? parseInt(altitude, 10) : NaN;
  const value = Number.isFinite(parsed) ? parsed : 0;
  const conf = confidence ?? 'medium';
  const confLabel =
    conf === 'high' ? '신뢰도 높음' : conf === 'low' ? '신뢰도 낮음 — 확인 필요' : '신뢰도 보통';
  const failed = !Number.isFinite(parsed);

  const confirm = () => {
    dispatch({
      type: 'CALIBRATE',
      altitude: value,
      pressure: state.livePressure,
      label: '표지판 보정',
    });
    router.replace('/main');
  };

  const correct = () => {
    router.replace({ pathname: '/voice-correct', params: { altitude: String(value) } });
  };

  const manualEntry = () => {
    router.replace({ pathname: '/manual-altitude', params: { initial: String(value) } });
  };

  return (
    <Screen variant="light">
      <Text style={styles.tinyHead}>인식 결과</Text>

      {uri ? (
        <View style={styles.preview}>
          <Image source={{ uri }} style={{ flex: 1 }} contentFit="cover" />
        </View>
      ) : (
        <View style={[styles.preview, styles.previewEmpty]}>
          <Text style={styles.previewEmptyText}>(미리보기 없음)</Text>
        </View>
      )}

      <View style={{ marginTop: 16 }}>
        <Text style={styles.micro}>자동 인식</Text>
        {failed ? (
          <Text style={[styles.bigNum, { fontSize: 56, color: Colors.gray500 }]}>
            인식 실패
          </Text>
        ) : (
          <Text style={styles.bigNum}>
            {value}
            <Text style={styles.unit}> m</Text>
          </Text>
        )}
      </View>

      <Text style={styles.note}>
        {raw ? `"${raw}"\n` : ''}
        {failed ? '직접 입력 또는 음성으로 보정해주세요' : confLabel}
      </Text>

      <View style={styles.spacer} />

      <View style={styles.row}>
        <View style={styles.flex}>
          <Button label="🎤 수정" variant="outline" onPress={correct} />
        </View>
        <View style={{ width: 8 }} />
        <View style={styles.flex}>
          <Button label="확인" variant="orange" onPress={confirm} />
        </View>
      </View>
      <Pressable onPress={manualEntry} hitSlop={12} style={styles.manualLink}>
        <Text style={styles.manualLinkText}>직접 입력</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tinyHead: { ...Type.micro, color: Colors.orange, marginBottom: Spacing.sm },
  preview: {
    height: 120,
    backgroundColor: Colors.gray100,
    borderWidth: 2,
    borderColor: Colors.gray200,
    borderStyle: 'dashed',
    overflow: 'hidden',
  },
  previewEmpty: { alignItems: 'center', justifyContent: 'center' },
  previewEmptyText: { ...Type.small, color: Colors.gray400 },
  micro: { ...Type.micro, color: Colors.gray500 },
  bigNum: {
    ...Type.mega,
    fontSize: 96,
    color: Colors.black,
    marginTop: 4,
  },
  unit: { fontSize: 28, fontWeight: '700' },
  note: { ...Type.small, color: Colors.gray500, marginTop: 16, lineHeight: 22 },
  spacer: { flex: 1 },
  row: { flexDirection: 'row' },
  flex: { flex: 1 },
  manualLink: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  manualLinkText: {
    ...Type.small,
    color: Colors.gray500,
    textDecorationLine: 'underline',
  },
});

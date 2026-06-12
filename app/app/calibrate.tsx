import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect, Circle } from 'react-native-svg';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Colors, Spacing, Type } from '@/constants/theme';
import { useStore } from '@/lib/store';

export default function Calibrate() {
  const { state, dispatch } = useStore();

  const onPhoto = () => {
    router.push('/camera');
  };

  const onSkip = () => {
    dispatch({
      type: 'CALIBRATE',
      altitude: 100,
      pressure: state.livePressure,
      label: '추정 시작점',
    });
    router.replace('/main');
  };

  return (
    <Screen variant="light">
      <Text style={styles.tinyHead}>시작점 보정</Text>
      <Text style={styles.title}>표지판을{'\n'}사진으로</Text>

      <View style={styles.iconWrap}>
        <Svg width={160} height={160} viewBox="0 0 100 100" fill="none" stroke={Colors.black} strokeWidth={6} strokeLinecap="square">
          <Rect x={20} y={25} width={60} height={42} />
          <Circle cx={50} cy={46} r={10} />
          <Rect x={42} y={20} width={16} height={6} fill={Colors.black} />
        </Svg>
      </View>

      <Text style={styles.note}>
        해발 표지가 보이게 촬영하세요.{'\n'}직접 입력도 가능합니다.
      </Text>

      <View style={styles.spacer} />

      <Button label="표지판 찍기" icon="📷" variant="orange" onPress={onPhoto} />
      <View style={{ height: Spacing.sm }} />
      <Button label="직접 입력" variant="outline" onPress={() => router.push('/manual-altitude')} />
      <View style={{ height: Spacing.sm }} />
      <Button label="건너뛰기" variant="outline" onPress={onSkip} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  tinyHead: {
    ...Type.micro,
    color: Colors.orange,
    marginBottom: Spacing.md,
  },
  title: {
    ...Type.med,
    fontSize: 32,
    lineHeight: 38,
    color: Colors.black,
    marginBottom: Spacing.xl,
  },
  iconWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    ...Type.small,
    color: Colors.gray500,
    textAlign: 'center',
    marginBottom: Spacing.md,
    lineHeight: 22,
  },
  spacer: { height: Spacing.md },
});

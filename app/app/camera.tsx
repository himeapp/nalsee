import { useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Colors, Type } from '@/constants/theme';
import { extractAltitude, SAMPLE_OCR_TEXTS } from '@/lib/ocr';

export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [facing] = useState<CameraType>('back');
  const cameraRef = useRef<CameraView | null>(null);

  if (!permission) {
    return <View style={styles.root} />;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.root, { padding: 24, justifyContent: 'center' }]}>
        <Text style={styles.permTitle}>카메라 권한 필요</Text>
        <Text style={styles.permBody}>
          표지판 자동 인식을 위해 카메라 접근이 필요합니다.{'\n'}사진은 폰을 떠나지 않습니다.
        </Text>
        <Pressable style={styles.btn} onPress={requestPermission}>
          <Text style={styles.btnText}>권한 허용</Text>
        </Pressable>
        <Pressable style={[styles.btn, styles.btnOutline]} onPress={() => router.back()}>
          <Text style={[styles.btnText, { color: Colors.white }]}>취소</Text>
        </Pressable>
      </View>
    );
  }

  const takeShot = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    try {
      const photo = await cameraRef.current?.takePictureAsync({ skipProcessing: true });
      const mockText = SAMPLE_OCR_TEXTS[Math.floor(Math.random() * SAMPLE_OCR_TEXTS.length)];
      const result = extractAltitude(mockText);
      router.replace({
        pathname: '/confirm-ocr',
        params: {
          altitude: result.altitude != null ? String(result.altitude) : '',
          confidence: result.confidence,
          raw: mockText,
          uri: photo?.uri ?? '',
        },
      });
    } catch {
      Alert.alert('촬영 실패', '다시 시도해주세요.');
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.headerRow}>
        <Text style={styles.headerText}>표지판 촬영</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.cancel}>취소</Text>
        </Pressable>
      </View>

      <View style={styles.cameraWrap}>
        <CameraView ref={cameraRef} style={styles.camera} facing={facing} />
        <View style={styles.cornerTL} />
        <View style={styles.cornerTR} />
        <View style={styles.cornerBL} />
        <View style={styles.cornerBR} />
        <View style={styles.hint}>
          <Text style={styles.hintText}>해발 표지가{'\n'}프레임 안에</Text>
        </View>
      </View>

      <Pressable style={styles.shutter} onPress={takeShot}>
        <View style={styles.shutterInner} />
      </Pressable>
      <Text style={styles.shutterHint}>탭하여 촬영</Text>
    </View>
  );
}

const corner = {
  position: 'absolute',
  width: 28,
  height: 28,
  borderColor: Colors.orange,
  borderWidth: 0,
} as const;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.gray900, paddingTop: 56, paddingBottom: 32 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  headerText: { ...Type.micro, color: Colors.white },
  cancel: { ...Type.micro, color: Colors.gray300 },

  cameraWrap: {
    flex: 1,
    marginHorizontal: 24,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 3,
    borderColor: Colors.orange,
    backgroundColor: Colors.gray800,
  },
  camera: { flex: 1 },
  cornerTL: { ...corner, top: -3, left: -3, borderTopWidth: 5, borderLeftWidth: 5 },
  cornerTR: { ...corner, top: -3, right: -3, borderTopWidth: 5, borderRightWidth: 5 },
  cornerBL: { ...corner, bottom: -3, left: -3, borderBottomWidth: 5, borderLeftWidth: 5 },
  cornerBR: { ...corner, bottom: -3, right: -3, borderBottomWidth: 5, borderRightWidth: 5 },
  hint: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  hintText: {
    ...Type.small,
    color: Colors.white,
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: Colors.orange,
    backgroundColor: Colors.white,
    alignSelf: 'center',
    marginTop: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.white,
  },
  shutterHint: {
    ...Type.micro,
    color: Colors.gray300,
    textAlign: 'center',
    marginTop: 12,
  },

  permTitle: { ...Type.med, color: Colors.white, marginBottom: 16 },
  permBody: { ...Type.small, color: Colors.gray300, lineHeight: 22, marginBottom: 32 },
  btn: {
    backgroundColor: Colors.orange,
    paddingVertical: 20,
    alignItems: 'center',
    marginTop: 12,
  },
  btnOutline: {
    backgroundColor: 'transparent',
    borderWidth: 3,
    borderColor: Colors.white,
  },
  btnText: { ...Type.med, color: Colors.white, fontSize: 18 },
});

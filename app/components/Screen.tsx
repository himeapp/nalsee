import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';
import { Colors } from '@/constants/theme';

type Props = {
  children: ReactNode;
  variant?: 'light' | 'dark' | 'alert' | 'night';
};

const backgrounds: Record<NonNullable<Props['variant']>, string> = {
  light: Colors.white,
  dark: Colors.black,
  alert: Colors.red,
  night: Colors.black,
};

export function Screen({ children, variant = 'light' }: Props) {
  const bg = backgrounds[variant];
  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      <StatusBar style={variant === 'light' ? 'dark' : 'light'} />
      <SafeAreaView style={styles.safe}>
        <View style={styles.content}>{children}</View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
  },
});

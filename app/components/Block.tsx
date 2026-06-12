import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Colors } from '@/constants/theme';

type Props = {
  children: ReactNode;
  variant?: 'light' | 'night' | 'invert';
  first?: boolean;
};

export function Block({ children, variant = 'light', first = false }: Props) {
  const borderColor =
    variant === 'night' ? Colors.red : variant === 'invert' ? Colors.white : Colors.black;
  return (
    <View
      style={[
        styles.block,
        first ? null : { borderTopWidth: 2, borderTopColor: borderColor, marginTop: 12 },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    paddingVertical: 16,
  },
});

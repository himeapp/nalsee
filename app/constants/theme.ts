import { Platform } from 'react-native';

export const Colors = {
  black: '#000000',
  white: '#FFFFFF',
  orange: '#FF6600',
  green: '#00B864',
  yellow: '#FFB800',
  red: '#D32F2F',
  gray900: '#0a0a0a',
  gray800: '#1a1a1a',
  gray700: '#2a2a2a',
  gray500: '#666666',
  gray400: '#888888',
  gray300: '#aaaaaa',
  gray200: '#cccccc',
  gray100: '#eeeeee',
};

export const StatusColors = {
  good: Colors.green,
  caution: Colors.yellow,
  danger: Colors.red,
} as const;

export type StatusLevel = keyof typeof StatusColors;

export const Type = {
  mega: { fontSize: 88, fontWeight: '900' as const, lineHeight: 88, letterSpacing: -3.5 },
  huge: { fontSize: 64, fontWeight: '900' as const, lineHeight: 64, letterSpacing: -1.5 },
  big: { fontSize: 40, fontWeight: '900' as const, lineHeight: 44, letterSpacing: -0.8 },
  med: { fontSize: 24, fontWeight: '800' as const, lineHeight: 30 },
  small: { fontSize: 14, fontWeight: '700' as const, lineHeight: 18 },
  micro: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 1.5, lineHeight: 14 },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Fonts = Platform.select({
  ios: { sans: 'system-ui', mono: 'ui-monospace' },
  default: { sans: 'normal', mono: 'monospace' },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, monospace",
  },
});

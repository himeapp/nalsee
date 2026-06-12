import { Stack } from 'expo-router';
import 'react-native-reanimated';
import { QaOverlay } from '@/components/QaOverlay';
import { StoreProvider } from '@/lib/store';

export default function RootLayout() {
  return (
    <StoreProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: '#FFFFFF' },
        }}
      />
      <QaOverlay />
    </StoreProvider>
  );
}

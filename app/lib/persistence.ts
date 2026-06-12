import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'trailkeeper:state:v1';

export type PersistedShape = {
  mode: 'day' | 'through' | null;
  startedAt: number | null;
  trailheadAltitude: number | null;
  trailheadName: string | null;
  currentAltitude: number | null;
  checkpoints: Array<{ altitude: number; timestamp: number; label?: string }>;
  location: { lat: number; lon: number; name: string };
  pressureSamples: Array<{ pressure: number; timestamp: number }>;
  lastPressureAtCalibration: number | null;
  savedAt: number;
};

export async function loadPersisted(): Promise<PersistedShape | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedShape;
    const ageHours = (Date.now() - parsed.savedAt) / 3600000;
    if (ageHours > 24) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function savePersisted(state: Omit<PersistedShape, 'savedAt'>): Promise<void> {
  try {
    const payload: PersistedShape = { ...state, savedAt: Date.now() };
    await AsyncStorage.setItem(KEY, JSON.stringify(payload));
  } catch {
    // ignore — persistence is best-effort
  }
}

export async function clearPersisted(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

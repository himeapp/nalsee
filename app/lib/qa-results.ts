import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'trailkeeper:qa-results:v1';

export type QaResultStatus = 'pass' | 'fail' | 'skip';

export type QaResult = {
  status: QaResultStatus;
  note?: string;
  recordedAt: number;
};

export type QaResultMap = Record<string, QaResult>;

export async function loadResults(): Promise<QaResultMap> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return {};
    return JSON.parse(raw) as QaResultMap;
  } catch {
    return {};
  }
}

export async function saveResults(results: QaResultMap): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(results));
  } catch {
    // best effort
  }
}

export async function clearResults(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // best effort
  }
}

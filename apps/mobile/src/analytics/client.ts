import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { createStageAnalytics } from '@stage/shared';

const endpoint = process.env.EXPO_PUBLIC_ANALYTICS_INGEST_URL;

// UUIDs come from expo-crypto's secure native generator; there is no weak fallback.
export const mobileAnalytics = createStageAnalytics({
  endpoint,
  platform: 'android',
  appVersion: '0.2.0',
  uuidGenerator: () => randomUUID(),
  storage: {
    getItem: (key) => AsyncStorage.getItem(key),
    setItem: (key, value) => AsyncStorage.setItem(key, value),
  },
});

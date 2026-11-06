import { createStageAnalytics } from '@stage/shared';

const endpoint = import.meta.env.VITE_ANALYTICS_INGEST_URL;

// UUIDs come from Web Crypto only. If unavailable, the call throws and analytics skips the event.
export const webAnalytics = createStageAnalytics({
  endpoint,
  platform: 'web',
  appVersion: '0.2.0',
  uuidGenerator: () => globalThis.crypto.randomUUID(),
  storage: {
    getItem: async (key) => window.localStorage.getItem(key),
    setItem: async (key, value) => window.localStorage.setItem(key, value),
  },
});

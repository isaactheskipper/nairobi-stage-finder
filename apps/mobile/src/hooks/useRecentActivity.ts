import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  parseStringArray,
  recordRecentId,
  recordRecentTerm,
  serializeStringArray,
} from '@stage/shared';

const RECENT_SEARCHES_KEY = 'stage.mobile.recentSearches.v1';
const RECENT_ROUTES_KEY = 'stage.mobile.recentRoutes.v1';

async function readKey(key: string): Promise<string[]> {
  try {
    if (Platform.OS === 'web') {
      const raw = (globalThis as unknown as { localStorage?: Storage }).localStorage?.getItem(key);
      return parseStringArray(raw ?? null);
    }
    const raw = await AsyncStorage.getItem(key);
    return parseStringArray(raw);
  } catch {
    return [];
  }
}

async function writeKey(key: string, items: string[]): Promise<void> {
  try {
    const payload = serializeStringArray(items);
    if (Platform.OS === 'web') {
      (globalThis as unknown as { localStorage?: Storage }).localStorage?.setItem(key, payload);
    } else {
      await AsyncStorage.setItem(key, payload);
    }
  } catch {
    // ignore write errors
  }
}

export function useRecentActivity() {
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [recentRouteIds, setRecentRouteIds] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([readKey(RECENT_SEARCHES_KEY), readKey(RECENT_ROUTES_KEY)]).then(
      ([searches, routes]) => {
        if (cancelled) return;
        setRecentSearches(searches);
        setRecentRouteIds(routes);
      }
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const recordSearch = useCallback((term: string) => {
    setRecentSearches((prev) => {
      const next = recordRecentTerm(prev, term, 6);
      void writeKey(RECENT_SEARCHES_KEY, next);
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    void writeKey(RECENT_SEARCHES_KEY, []);
  }, []);

  const recordRouteVisit = useCallback((routeId: string) => {
    setRecentRouteIds((prev) => {
      const next = recordRecentId(prev, routeId, 8);
      void writeKey(RECENT_ROUTES_KEY, next);
      return next;
    });
  }, []);

  return {
    recentSearches,
    recentRouteIds,
    recordSearch,
    clearRecentSearches,
    recordRouteVisit,
  };
}

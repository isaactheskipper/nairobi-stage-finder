import { useCallback, useState, useEffect } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  parseStringArray,
  serializeStringArray,
  toggleId,
} from '@stage/shared';

const SAVED_ROUTES_KEY = 'stage.mobile.savedRoutes.v1';
const SAVED_STAGES_KEY = 'stage.mobile.savedStages.v1';

async function loadIds(key: string): Promise<string[]> {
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

async function persistIds(key: string, ids: string[]): Promise<void> {
  try {
    const payload = serializeStringArray(ids);
    if (Platform.OS === 'web') {
      (globalThis as unknown as { localStorage?: Storage }).localStorage?.setItem(key, payload);
    } else {
      await AsyncStorage.setItem(key, payload);
    }
  } catch {
    // ignore write errors
  }
}

export function useSavedRoutes() {
  const [savedRouteIds, setSavedRouteIds] = useState<string[]>([]);
  const [savedStageIds, setSavedStageIds] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadIds(SAVED_ROUTES_KEY), loadIds(SAVED_STAGES_KEY)]).then(
      ([routes, stages]) => {
        if (cancelled) return;
        setSavedRouteIds(routes);
        setSavedStageIds(stages);
      }
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const isRouteSaved = useCallback(
    (routeId: string) => savedRouteIds.includes(routeId),
    [savedRouteIds]
  );

  const toggleSaveRoute = useCallback((routeId: string) => {
    setSavedRouteIds((prev) => {
      const next = toggleId(prev, routeId);
      void persistIds(SAVED_ROUTES_KEY, next);
      return next;
    });
  }, []);

  const isStageSaved = useCallback(
    (stageId: string) => savedStageIds.includes(stageId),
    [savedStageIds]
  );

  const toggleSaveStage = useCallback((stageId: string) => {
    setSavedStageIds((prev) => {
      const next = toggleId(prev, stageId);
      void persistIds(SAVED_STAGES_KEY, next);
      return next;
    });
  }, []);

  const clearAllSaved = useCallback(() => {
    setSavedRouteIds([]);
    setSavedStageIds([]);
    void persistIds(SAVED_ROUTES_KEY, []);
    void persistIds(SAVED_STAGES_KEY, []);
  }, []);

  return {
    savedRouteIds,
    savedStageIds,
    isRouteSaved,
    toggleSaveRoute,
    isStageSaved,
    toggleSaveStage,
    clearAllSaved,
  };
}

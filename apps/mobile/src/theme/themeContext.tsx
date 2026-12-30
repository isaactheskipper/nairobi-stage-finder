import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AccessibilityInfo, Appearance, Platform, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  parseThemePreference,
  resolveThemePreference,
  STAGE_SEMANTIC_THEMES,
  ThemePreference,
} from '@stage/shared';

export type ThemeMode = 'dark' | 'light';
export type { ThemePreference };

export interface StageThemeColors {
  mode: ThemeMode;
  isDark: boolean;
  // Core surfaces
  background: string;
  surfaceElevated: string;
  surfaceSecondary: string;
  surfaceRecessed: string;
  surfaceSolid: string;
  surfaceSolidSecondary: string;
  surfaceInset: string;
  surfaceGlass: string;
  surfaceGlassStrong: string;
  glassHighlight: string;
  accentGlow: string;
  ambientGlowPrimary: string;
  ambientGlowSecondary: string;
  // Secondary button / Location CTA surface
  heroSurface: string;
  heroBorder: string;
  heroText: string;
  heroSubtext: string;
  // Typography
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textOnAccent: string;
  // Accents
  accentPrimary: string;
  accentElectric: string;
  accentTint: string;
  accentSoft: string;
  accentBright: string;
  accentBorder: string;
  // Route square badge
  badgeBg: string;
  badgeText: string;
  badgeSubtext: string;
  // Borders & dividers
  borderSubtle: string;
  borderStrong: string;
  // Verification & status ("Needs verification" amber pill)
  warningBg: string;
  warningBorder: string;
  warningText: string;
  dangerBg: string;
  dangerText: string;
  infoBlue: string;
  infoBlueBg: string;
  // Navigation & overlays
  navSurface: string;
  navBorder: string;
  overlay: string;
  skeleton: string;
  // Map specific
  mapCanvas: string;
  mapGridLine: string;
  mapCorridorStroke: string;
  mapStreetLabel: string;
  mapStageInactive: string;
  mapStageInactiveText: string;
  mapFooterBg: string;
  // Inputs
  inputBg: string;
  inputBorder: string;
  inputBorderFocus: string;
  inputText: string;
  inputPlaceholder: string;
}

const LIGHT = STAGE_SEMANTIC_THEMES.light;
const DARK = STAGE_SEMANTIC_THEMES.dark;

export const DARK_THEME_COLORS: StageThemeColors = {
  mode: 'dark',
  isDark: true,
  background: DARK.canvas,
  surfaceElevated: DARK.surfaceElevated,
  surfaceSecondary: DARK.surfaceMuted,
  surfaceRecessed: DARK.surfaceInset,
  surfaceSolid: DARK.surface,
  surfaceSolidSecondary: DARK.surfaceMuted,
  surfaceInset: DARK.surfaceInset,
  surfaceGlass: 'rgba(17, 26, 22, 0.86)',
  surfaceGlassStrong: 'rgba(12, 20, 17, 0.94)',
  glassHighlight: 'rgba(255, 255, 255, 0.16)',
  accentGlow: 'rgba(43, 217, 133, 0.22)',
  ambientGlowPrimary: 'rgba(43, 217, 133, 0.075)',
  ambientGlowSecondary: 'rgba(31, 168, 104, 0.05)',
  heroSurface: 'rgba(20, 43, 34, 0.78)',
  heroBorder: 'rgba(43, 217, 133, 0.34)',
  heroText: '#ECF0EE',
  heroSubtext: '#9AA6A0',
  textPrimary: DARK.textPrimary,
  textSecondary: DARK.textSecondary,
  textMuted: DARK.textMuted,
  textOnAccent: DARK.textOnAccent,
  accentPrimary: DARK.accent,
  accentElectric: DARK.accentBright,
  accentTint: DARK.accentSoft,
  accentSoft: DARK.accentSoft,
  accentBright: DARK.accentBright,
  accentBorder: DARK.accentBorder,
  badgeBg: '#1FA868',
  badgeText: '#FFFFFF',
  badgeSubtext: '#A7F3D0',
  borderSubtle: DARK.border,
  borderStrong: DARK.borderStrong,
  warningBg: DARK.warningBg,
  warningBorder: DARK.warningBorder,
  warningText: DARK.warning,
  dangerBg: DARK.dangerBg,
  dangerText: DARK.danger,
  infoBlue: DARK.info,
  infoBlueBg: DARK.infoBg,
  navSurface: DARK.navSurface,
  navBorder: DARK.navBorder,
  overlay: DARK.overlay,
  skeleton: DARK.skeleton,
  mapCanvas: DARK.mapCanvas,
  mapGridLine: DARK.mapGrid,
  mapCorridorStroke: DARK.mapCorridor,
  mapStreetLabel: DARK.mapLabel,
  mapStageInactive: 'rgba(28, 40, 35, 0.85)',
  mapStageInactiveText: '#D5E2DC',
  mapFooterBg: 'rgba(14, 21, 18, 0.90)',
  inputBg: DARK.inputBg,
  inputBorder: DARK.inputBorder,
  inputBorderFocus: DARK.inputBorderFocus,
  inputText: DARK.inputText,
  inputPlaceholder: DARK.inputPlaceholder,
};

export const LIGHT_THEME_COLORS: StageThemeColors = {
  mode: 'light',
  isDark: false,
  background: LIGHT.canvas,
  surfaceElevated: LIGHT.surfaceElevated,
  surfaceSecondary: LIGHT.surfaceMuted,
  surfaceRecessed: LIGHT.surfaceInset,
  surfaceSolid: LIGHT.surface,
  surfaceSolidSecondary: LIGHT.surfaceMuted,
  surfaceInset: LIGHT.surfaceInset,
  surfaceGlass: 'rgba(255, 255, 255, 0.88)',
  surfaceGlassStrong: 'rgba(255, 255, 255, 0.95)',
  glassHighlight: 'rgba(255, 255, 255, 0.95)',
  accentGlow: 'rgba(14, 117, 68, 0.18)',
  ambientGlowPrimary: 'rgba(30, 215, 119, 0.10)',
  ambientGlowSecondary: 'rgba(14, 117, 68, 0.06)',
  heroSurface: 'rgba(229, 245, 236, 0.84)',
  heroBorder: 'rgba(14, 117, 68, 0.36)',
  heroText: '#111613',
  heroSubtext: '#4B5563',
  textPrimary: LIGHT.textPrimary,
  textSecondary: LIGHT.textSecondary,
  textMuted: LIGHT.textMuted,
  textOnAccent: LIGHT.textOnAccent,
  accentPrimary: LIGHT.accent,
  accentElectric: LIGHT.accentBright,
  accentTint: LIGHT.accentSoft,
  accentSoft: LIGHT.accentSoft,
  accentBright: LIGHT.accentBright,
  accentBorder: LIGHT.accentBorder,
  badgeBg: '#0E7544',
  badgeText: '#FFFFFF',
  badgeSubtext: '#D1FAE5',
  borderSubtle: LIGHT.border,
  borderStrong: LIGHT.borderStrong,
  warningBg: LIGHT.warningBg,
  warningBorder: LIGHT.warningBorder,
  warningText: LIGHT.warning,
  dangerBg: LIGHT.dangerBg,
  dangerText: LIGHT.danger,
  infoBlue: LIGHT.info,
  infoBlueBg: LIGHT.infoBg,
  navSurface: LIGHT.navSurface,
  navBorder: LIGHT.navBorder,
  overlay: LIGHT.overlay,
  skeleton: LIGHT.skeleton,
  mapCanvas: LIGHT.mapCanvas,
  mapGridLine: LIGHT.mapGrid,
  mapCorridorStroke: LIGHT.mapCorridor,
  mapStreetLabel: LIGHT.mapLabel,
  mapStageInactive: 'rgba(255, 255, 255, 0.90)',
  mapStageInactiveText: '#111613',
  mapFooterBg: 'rgba(255, 255, 255, 0.92)',
  inputBg: LIGHT.inputBg,
  inputBorder: LIGHT.inputBorder,
  inputBorderFocus: LIGHT.inputBorderFocus,
  inputText: LIGHT.inputText,
  inputPlaceholder: LIGHT.inputPlaceholder,
};

const THEME_STORAGE_KEY = 'stage.mobile.theme.v5';
const LEGACY_THEME_STORAGE_KEY = 'stage.mobile.theme.v4';
let memoryCachedPreference: ThemePreference | null = null;

function readWebStoredPreference(): ThemePreference | null {
  try {
    const g = globalThis as unknown as {
      localStorage?: { getItem: (k: string) => string | null };
    };
    const raw =
      g.localStorage?.getItem(THEME_STORAGE_KEY) ??
      g.localStorage?.getItem(LEGACY_THEME_STORAGE_KEY);
    if (raw) {
      const parsed = parseThemePreference(raw);
      memoryCachedPreference = parsed;
      return parsed;
    }
  } catch {
    // Ignore storage read errors in restricted runtimes
  }
  return memoryCachedPreference;
}

async function readStoredPreference(): Promise<ThemePreference | null> {
  if (Platform.OS === 'web') {
    return readWebStoredPreference();
  }
  try {
    const raw = await AsyncStorage.getItem(THEME_STORAGE_KEY);
    if (raw) {
      const parsed = parseThemePreference(raw);
      memoryCachedPreference = parsed;
      return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return memoryCachedPreference;
}

async function persistThemePreference(preference: ThemePreference): Promise<void> {
  memoryCachedPreference = preference;
  try {
    if (Platform.OS === 'web') {
      const g = globalThis as unknown as {
        localStorage?: { setItem: (k: string, v: string) => void };
      };
      g.localStorage?.setItem(THEME_STORAGE_KEY, preference);
      return;
    }
    await AsyncStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Ignore storage write errors
  }
}

interface StageThemeContextValue {
  theme: StageThemeColors;
  mode: ThemeMode;
  preference: ThemePreference;
  hydrated: boolean;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  setThemePreference: (preference: ThemePreference) => void;
  reduceMotion: boolean;
}

const StageThemeContext = createContext<StageThemeContextValue>({
  theme: DARK_THEME_COLORS,
  mode: 'dark',
  preference: 'system',
  hydrated: true,
  toggleTheme: () => undefined,
  setThemeMode: () => undefined,
  setThemePreference: () => undefined,
  reduceMotion: false,
});

export const StageThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const systemColorScheme = useColorScheme() ?? Appearance.getColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>(
    () => memoryCachedPreference ?? 'system'
  );
  const [hydrated, setHydrated] = useState<boolean>(Platform.OS === 'web');
  const [reduceMotion, setReduceMotion] = useState<boolean>(false);

  // Hydrate persisted preference before first paint on native to avoid theme flash.
  useEffect(() => {
    let mounted = true;
    readStoredPreference()
      .then((stored) => {
        if (!mounted) return;
        if (stored) setPreferenceState(stored);
        setHydrated(true);
      })
      .catch(() => {
        if (mounted) setHydrated(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(Boolean(enabled));
      })
      .catch(() => undefined);

    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        if (mounted) setReduceMotion(Boolean(enabled));
      }
    );
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  const effectiveMode: ThemeMode = useMemo(
    () => resolveThemePreference(preference, systemColorScheme),
    [preference, systemColorScheme]
  );

  const setThemePreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    void persistThemePreference(next);
  }, []);

  const setThemeMode = useCallback(
    (nextMode: ThemeMode) => {
      setThemePreference(nextMode);
    },
    [setThemePreference]
  );

  const toggleTheme = useCallback(() => {
    setThemePreference(effectiveMode === 'dark' ? 'light' : 'dark');
  }, [effectiveMode, setThemePreference]);

  const theme =
    effectiveMode === 'dark' ? DARK_THEME_COLORS : LIGHT_THEME_COLORS;

  const value = useMemo(
    () => ({
      theme,
      mode: effectiveMode,
      preference,
      hydrated,
      toggleTheme,
      setThemeMode,
      setThemePreference,
      reduceMotion,
    }),
    [
      theme,
      effectiveMode,
      preference,
      hydrated,
      toggleTheme,
      setThemeMode,
      setThemePreference,
      reduceMotion,
    ]
  );

  return (
    <StageThemeContext.Provider value={value}>
      {children}
    </StageThemeContext.Provider>
  );
};

export function useStageTheme(): StageThemeContextValue {
  return useContext(StageThemeContext);
}

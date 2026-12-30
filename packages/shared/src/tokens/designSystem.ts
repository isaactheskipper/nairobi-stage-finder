/**
 * STAGE — Shared Visual Identity & Design Token System
 * Built for high-contrast outdoor legibility on Nairobi streets across Web and Android.
 */

export const STAGE_COLORS = {
  // Architectural Neutral Light Surfaces (Low-glare limestone & concrete)
  canvas: '#F5F4F0',
  surfacePrimary: '#FFFFFF',
  surfaceSecondary: '#EAE8E1',
  surfaceRecessed: '#E0DDD4',
  borderSubtle: '#D6D3C9',
  borderStrong: '#111513',

  // Deep Tarmac & Ink Typography
  inkPrimary: '#111513',
  inkSecondary: '#474D49',
  inkMuted: '#6E7570',
  inkOnDark: '#F7F8F6',
  inkMutedOnDark: '#9CA69F',

  // Dark / Night & Signage Surfaces (Inspired by Nairobi bus destination boards)
  nightCanvas: '#0C100E',
  nightSurface: '#141A17',
  nightSurfaceElevated: '#1C2420',
  nightBorder: '#28332D',

  // Distinctive STAGE Signal Green Accent (PRESERVED brand green)
  signalGreen: '#00B84C',
  signalGreenHover: '#009E40',
  signalGreenBright: '#16E065',
  signalGreenTint: '#E5F7EC',
  signalGreenDarkTint: '#0D2B19',

  // Honest Status & Wayfinding Accents
  demoAmber: '#D97706',
  demoAmberBg: '#FEF3C7',
  demoAmberBorder: '#F59E0B',
  routeBlue: '#1D4ED8',
  routeBlueBg: '#DBEAFE',
  dangerRed: '#DC2626',

  // Component-neutral surfaces (complementary, green-free)
  surfaceInverseLight: '#101613',
  surfaceInverseDark: '#F7F8F6',
  inputBg: '#FFFFFF',
  inputBorder: '#D6D3C9',
  inputBorderFocus: '#00B84C',
  skeleton: '#E4ECE7',
} as const;

export const STAGE_TYPOGRAPHY = {
  fontFamilyWeb: {
    sans: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    mono: "'JetBrains Mono', 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace",
  },
  fontFamilyNative: {
    sans: 'System',
    mono: 'monospace',
  },
  scale: {
    heroDisplay: { size: 36, lineHeight: 42, letterSpacing: -1.1, weight: '800' as const },
    titleLarge: { size: 26, lineHeight: 32, letterSpacing: -0.6, weight: '700' as const },
    titleMedium: { size: 20, lineHeight: 26, letterSpacing: -0.4, weight: '700' as const },
    titleSmall: { size: 16, lineHeight: 22, letterSpacing: -0.2, weight: '600' as const },
    bodyLarge: { size: 16, lineHeight: 24, letterSpacing: 0, weight: '400' as const },
    bodyMedium: { size: 14, lineHeight: 21, letterSpacing: 0, weight: '400' as const },
    caption: { size: 12, lineHeight: 17, letterSpacing: 0.1, weight: '500' as const },
    telemetryMono: { size: 13, lineHeight: 18, letterSpacing: 0.4, weight: '600' as const },
  },
} as const;

export const STAGE_SPACING = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  section: 64,
} as const;

export const STAGE_RADIUS = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  xxl: 34,
  pill: 999,
} as const;

export const STAGE_ICON_SIZES = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 28,
} as const;

export const STAGE_ELEVATION = {
  none: 'none',
  subtle: '0 2px 8px rgba(10, 24, 18, 0.05)',
  card: '0 8px 24px -10px rgba(10, 24, 18, 0.16), 0 2px 6px rgba(10, 24, 18, 0.05)',
  floating:
    '0 18px 40px -14px rgba(10, 24, 18, 0.28), 0 4px 12px rgba(10, 24, 18, 0.08)',
  accent: '0 10px 26px -10px rgba(14, 117, 68, 0.45)',
} as const;

export interface StageSemanticTheme {
  mode: 'light' | 'dark';
  canvas: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  surfaceInset: string;
  surfaceInverse: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textOnAccent: string;
  textOnInverse: string;
  accent: string;
  accentStrong: string;
  accentBright: string;
  accentSoft: string;
  accentBorder: string;
  border: string;
  borderStrong: string;
  warning: string;
  warningBg: string;
  warningBorder: string;
  danger: string;
  dangerBg: string;
  info: string;
  infoBg: string;
  mapCanvas: string;
  mapGrid: string;
  mapCorridor: string;
  mapLabel: string;
  navSurface: string;
  navBorder: string;
  overlay: string;
  skeleton: string;
  inputBg: string;
  inputBorder: string;
  inputBorderFocus: string;
  inputText: string;
  inputPlaceholder: string;
}

/**
 * Semantic light/dark palettes derived from the existing STAGE brand greens.
 * Brand green is preserved: deep green (#0E7544) on light, bright signal green
 * (#2BD985) on dark, with the original #1ED777 / #00B84C accents retained.
 */
export const STAGE_SEMANTIC_THEMES: Record<'light' | 'dark', StageSemanticTheme> = {
  light: {
    mode: 'light',
    canvas: '#F3F6F4',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceMuted: '#EAF0EC',
    surfaceInset: '#DFE8E2',
    surfaceInverse: '#101613',
    textPrimary: '#101613',
    textSecondary: '#5B6862',
    textMuted: '#87938D',
    textOnAccent: '#FFFFFF',
    textOnInverse: '#F4F8F5',
    accent: '#0E7544',
    accentStrong: '#0A5C35',
    accentBright: '#1ED777',
    accentSoft: '#E2F5EA',
    accentBorder: 'rgba(14, 117, 68, 0.26)',
    border: 'rgba(16, 22, 19, 0.08)',
    borderStrong: 'rgba(16, 22, 19, 0.16)',
    warning: '#B45309',
    warningBg: '#FEF3C7',
    warningBorder: 'rgba(245, 158, 11, 0.45)',
    danger: '#B91C1C',
    dangerBg: '#FEE2E2',
    info: '#2563EB',
    infoBg: '#DBEAFE',
    mapCanvas: '#E7EFEA',
    mapGrid: '#D5E2DA',
    mapCorridor: '#B8CEC1',
    mapLabel: '#4D6155',
    navSurface: 'rgba(255, 255, 255, 0.94)',
    navBorder: 'rgba(16, 22, 19, 0.10)',
    overlay: 'rgba(8, 16, 12, 0.42)',
    skeleton: '#E4ECE7',
    inputBg: '#FFFFFF',
    inputBorder: 'rgba(16, 22, 19, 0.12)',
    inputBorderFocus: '#0E7544',
    inputText: '#101613',
    inputPlaceholder: '#87938D',
  },
  dark: {
    mode: 'dark',
    canvas: '#070D0B',
    surface: '#111A16',
    surfaceElevated: '#16211C',
    surfaceMuted: '#1B2822',
    surfaceInset: '#0B1310',
    surfaceInverse: '#F0F5F2',
    textPrimary: '#F0F5F2',
    textSecondary: '#A5B4AD',
    textMuted: '#73827B',
    textOnAccent: '#05140C',
    textOnInverse: '#0B1310',
    accent: '#2BD985',
    accentStrong: '#1FA868',
    accentBright: '#2BD985',
    accentSoft: 'rgba(43, 217, 133, 0.14)',
    accentBorder: 'rgba(43, 217, 133, 0.36)',
    border: 'rgba(255, 255, 255, 0.09)',
    borderStrong: 'rgba(255, 255, 255, 0.18)',
    warning: '#F5B73B',
    warningBg: 'rgba(51, 36, 11, 0.72)',
    warningBorder: 'rgba(245, 183, 59, 0.38)',
    danger: '#F87171',
    dangerBg: 'rgba(239, 68, 68, 0.16)',
    info: '#60A5FA',
    infoBg: 'rgba(59, 130, 246, 0.16)',
    mapCanvas: '#0A110F',
    mapGrid: '#14221E',
    mapCorridor: '#1E352E',
    mapLabel: '#60786E',
    navSurface: 'rgba(17, 26, 22, 0.94)',
    navBorder: 'rgba(255, 255, 255, 0.12)',
    overlay: 'rgba(0, 0, 0, 0.58)',
    skeleton: '#1A2621',
    inputBg: '#16211C',
    inputBorder: 'rgba(255, 255, 255, 0.14)',
    inputBorderFocus: '#2BD985',
    inputText: '#F0F5F2',
    inputPlaceholder: '#73827B',
  },
} as const;

/**
 * Shared component-system tokens used by the reusable journey UI components
 * on both web and React Native. Colours are split into light/dark variants so
 * each platform can map them to CSS variables or React Native theme objects.
 */
export const STAGE_COMPONENT_TOKENS = {
  radius: {
    card: STAGE_RADIUS.lg,
    cardCompact: STAGE_RADIUS.md,
    sheet: STAGE_RADIUS.xl,
    control: 16,
    button: 16,
    chip: STAGE_RADIUS.pill,
    indicator: STAGE_RADIUS.pill,
    iconButton: 12,
    nav: 24,
    navPill: STAGE_RADIUS.pill,
    badge: STAGE_RADIUS.xs,
    alert: 14,
    timelineNode: STAGE_RADIUS.pill,
  },
  spacing: {
    screenX: 16,
    cardX: 15,
    cardY: 15,
    cardGap: 14,
    stack: 14,
    row: 10,
    inline: 6,
    sectionTop: 20,
    sheetX: 18,
    navX: 6,
    navY: 7,
  },
  icon: {
    xs: STAGE_ICON_SIZES.xs,
    sm: 14,
    md: 16,
    lg: STAGE_ICON_SIZES.md,
    xl: STAGE_ICON_SIZES.lg,
    hero: 28,
    regularWeight: 'regular' as const,
    activeWeight: 'fill' as const,
  },
  typography: {
    eyebrow: { size: 10, lineHeight: 13, weight: 800, letterSpacing: 1.2 },
    cardTitle: { size: 16.5, lineHeight: 22, weight: 800, letterSpacing: -0.35 },
    cardTitleSmall: { size: 14.5, lineHeight: 19, weight: 700, letterSpacing: -0.2 },
    rowTitle: { size: 14.5, lineHeight: 19, weight: 700, letterSpacing: -0.1 },
    body: { size: 12.5, lineHeight: 18, weight: 500, letterSpacing: 0 },
    meta: { size: 11.5, lineHeight: 15, weight: 600, letterSpacing: 0 },
    button: { size: 14, lineHeight: 19, weight: 800, letterSpacing: -0.1 },
    badge: { size: 11, lineHeight: 14, weight: 800, letterSpacing: 0.1 },
    navLabel: { size: 10.5, lineHeight: 13, weight: 600, letterSpacing: 0 },
  },
  surface: {
    card: { light: '#FFFFFF', dark: '#111A16' },
    cardElevated: { light: '#FFFFFF', dark: '#16211C' },
    cardMuted: { light: '#EAF0EC', dark: '#1B2822' },
    sheet: { light: '#FFFFFF', dark: '#111A16' },
    nav: { light: '#FFFFFF', dark: '#111A16' },
    input: { light: '#FFFFFF', dark: '#16211C' },
    iconDisc: { light: '#E2F5EA', dark: 'rgba(43, 217, 133, 0.14)' },
  },
  border: {
    subtle: { light: 'rgba(16, 22, 19, 0.08)', dark: 'rgba(255, 255, 255, 0.09)' },
    strong: { light: 'rgba(16, 22, 19, 0.16)', dark: 'rgba(255, 255, 255, 0.18)' },
    selected: { light: '#0E7544', dark: '#2BD985' },
  },
  state: {
    selected: {
      bg: { light: '#E2F5EA', dark: 'rgba(43, 217, 133, 0.14)' },
      border: { light: 'rgba(14, 117, 68, 0.26)', dark: 'rgba(43, 217, 133, 0.36)' },
      text: { light: '#0E7544', dark: '#2BD985' },
      icon: { light: '#0E7544', dark: '#2BD985' },
    },
    unselected: {
      bg: { light: '#FFFFFF', dark: '#111A16' },
      border: { light: 'rgba(16, 22, 19, 0.08)', dark: 'rgba(255, 255, 255, 0.09)' },
      text: { light: '#5B6862', dark: '#A5B4AD' },
      icon: { light: '#5B6862', dark: '#A5B4AD' },
    },
  },
  alert: {
    info: {
      bg: { light: '#EAF0EC', dark: '#1B2822' },
      border: { light: 'rgba(16, 22, 19, 0.08)', dark: 'rgba(255, 255, 255, 0.09)' },
      fg: { light: '#5B6862', dark: '#A5B4AD' },
      icon: { light: '#0E7544', dark: '#2BD985' },
    },
    warning: {
      bg: { light: '#FEF3C7', dark: 'rgba(51, 36, 11, 0.72)' },
      border: { light: 'rgba(245, 158, 11, 0.45)', dark: 'rgba(245, 183, 59, 0.38)' },
      fg: { light: '#B45309', dark: '#F5B73B' },
      icon: { light: '#B45309', dark: '#F5B73B' },
    },
    success: {
      bg: { light: '#E2F5EA', dark: 'rgba(43, 217, 133, 0.14)' },
      border: { light: 'rgba(14, 117, 68, 0.26)', dark: 'rgba(43, 217, 133, 0.36)' },
      fg: { light: '#0E7544', dark: '#2BD985' },
      icon: { light: '#0E7544', dark: '#2BD985' },
    },
    danger: {
      bg: { light: '#FEE2E2', dark: 'rgba(239, 68, 68, 0.16)' },
      border: { light: 'rgba(185, 28, 28, 0.24)', dark: 'rgba(248, 113, 113, 0.34)' },
      fg: { light: '#B91C1C', dark: '#F87171' },
      icon: { light: '#B91C1C', dark: '#F87171' },
    },
  },
  shadow: {
    card: {
      light: '0 8px 24px -10px rgba(10, 24, 18, 0.16), 0 2px 6px rgba(10, 24, 18, 0.05)',
      dark: '0 14px 30px -18px rgba(0, 0, 0, 0.75)',
    },
    floating: {
      light: '0 16px 34px -14px rgba(8, 40, 24, 0.3), 0 3px 9px rgba(8, 40, 24, 0.08)',
      dark: '0 16px 34px -14px rgba(0, 0, 0, 0.7), 0 3px 9px rgba(0, 0, 0, 0.4)',
    },
    sheet: {
      light: '0 -14px 32px -18px rgba(4, 28, 16, 0.35)',
      dark: '0 -14px 32px -18px rgba(0, 0, 0, 0.7)',
    },
  },
} as const;

type StageMode = 'light' | 'dark';
type ModePair = { light: string; dark: string };

function pickMode<T extends ModePair>(pair: T, mode: StageMode): T[StageMode] {
  return pair[mode];
}

export interface StageComponentTheme {
  mode: StageMode;
  radius: typeof STAGE_COMPONENT_TOKENS.radius;
  spacing: typeof STAGE_COMPONENT_TOKENS.spacing;
  icon: typeof STAGE_COMPONENT_TOKENS.icon;
  typography: typeof STAGE_COMPONENT_TOKENS.typography;
  surface: {
    card: string;
    cardElevated: string;
    cardMuted: string;
    sheet: string;
    nav: string;
    input: string;
    iconDisc: string;
  };
  border: {
    subtle: string;
    strong: string;
    selected: string;
  };
  state: {
    selected: { bg: string; border: string; text: string; icon: string };
    unselected: { bg: string; border: string; text: string; icon: string };
  };
  alert: Record<
    'info' | 'warning' | 'success' | 'danger',
    { bg: string; border: string; fg: string; icon: string }
  >;
  shadow: {
    card: string;
    floating: string;
    sheet: string;
  };
}

/** Resolve the component token set for a single light/dark theme. */
export function getStageComponentTheme(mode: StageMode): StageComponentTheme {
  const t = STAGE_COMPONENT_TOKENS;
  const pickAlert = (tone: keyof typeof t.alert) => ({
    bg: pickMode(t.alert[tone].bg, mode),
    border: pickMode(t.alert[tone].border, mode),
    fg: pickMode(t.alert[tone].fg, mode),
    icon: pickMode(t.alert[tone].icon, mode),
  });
  return {
    mode,
    radius: t.radius,
    spacing: t.spacing,
    icon: t.icon,
    typography: t.typography,
    surface: {
      card: pickMode(t.surface.card, mode),
      cardElevated: pickMode(t.surface.cardElevated, mode),
      cardMuted: pickMode(t.surface.cardMuted, mode),
      sheet: pickMode(t.surface.sheet, mode),
      nav: pickMode(t.surface.nav, mode),
      input: pickMode(t.surface.input, mode),
      iconDisc: pickMode(t.surface.iconDisc, mode),
    },
    border: {
      subtle: pickMode(t.border.subtle, mode),
      strong: pickMode(t.border.strong, mode),
      selected: pickMode(t.border.selected, mode),
    },
    state: {
      selected: {
        bg: pickMode(t.state.selected.bg, mode),
        border: pickMode(t.state.selected.border, mode),
        text: pickMode(t.state.selected.text, mode),
        icon: pickMode(t.state.selected.icon, mode),
      },
      unselected: {
        bg: pickMode(t.state.unselected.bg, mode),
        border: pickMode(t.state.unselected.border, mode),
        text: pickMode(t.state.unselected.text, mode),
        icon: pickMode(t.state.unselected.icon, mode),
      },
    },
    alert: {
      info: pickAlert('info'),
      warning: pickAlert('warning'),
      success: pickAlert('success'),
      danger: pickAlert('danger'),
    },
    shadow: {
      card: pickMode(t.shadow.card, mode),
      floating: pickMode(t.shadow.floating, mode),
      sheet: pickMode(t.shadow.sheet, mode),
    },
  };
}

export const STAGE_MOTION = {
  fastMs: 150,
  normalMs: 240,
  slowMs: 380,
  easingStandard: 'cubic-bezier(0.22, 1, 0.36, 1)',
} as const;

export const STAGE_GLASS_TOKENS = {
  dark: {
    canvas: '#0A0F0D',
    surfaceCard: 'rgba(20, 29, 26, 0.76)',
    surfaceSecondary: 'rgba(28, 40, 35, 0.68)',
    surfaceFloating: 'rgba(18, 26, 23, 0.85)',
    surfaceSheet: 'rgba(14, 21, 18, 0.91)',
    borderSubtle: 'rgba(255, 255, 255, 0.08)',
    borderStrong: 'rgba(255, 255, 255, 0.16)',
    innerHighlight: 'rgba(255, 255, 255, 0.12)',
    accentGlow: 'rgba(43, 217, 133, 0.22)',
    ambientGlowPrimary: 'rgba(43, 217, 133, 0.08)',
    ambientGlowSecondary: 'rgba(31, 168, 104, 0.05)',
  },
  light: {
    canvas: '#F3F6F4',
    surfaceCard: 'rgba(255, 255, 255, 0.80)',
    surfaceSecondary: 'rgba(235, 241, 237, 0.76)',
    surfaceFloating: 'rgba(255, 255, 255, 0.88)',
    surfaceSheet: 'rgba(255, 255, 255, 0.93)',
    borderSubtle: 'rgba(17, 22, 19, 0.08)',
    borderStrong: 'rgba(17, 22, 19, 0.16)',
    innerHighlight: 'rgba(255, 255, 255, 0.78)',
    accentGlow: 'rgba(14, 117, 68, 0.18)',
    ambientGlowPrimary: 'rgba(30, 215, 119, 0.10)',
    ambientGlowSecondary: 'rgba(14, 117, 68, 0.06)',
  },
  blurWebPx: {
    subtle: 8,
    card: 12,
    floating: 16,
    sheet: 22,
  },
} as const;

export type StageViewMode =
  | 'overview'
  | 'search'
  | 'results'
  | 'nearby'
  | 'stage-details'
  | 'walking-nav'
  | 'saved'
  | 'profile';

export interface StageNavItem {
  id: StageViewMode;
  label: string;
  matches: StageViewMode[];
}

/** Five primary destinations shared by Android and Web. */
export const STAGE_NAV_ITEMS: readonly StageNavItem[] = [
  { id: 'overview', label: 'Home', matches: ['overview'] },
  { id: 'search', label: 'Search', matches: ['search'] },
  { id: 'nearby', label: 'Stages', matches: ['nearby', 'results'] },
  { id: 'saved', label: 'Saved', matches: ['saved'] },
  { id: 'profile', label: 'Profile', matches: ['profile'] },
] as const;



import { Easing, Platform, ViewStyle } from 'react-native';
import { STAGE_COMPONENT_TOKENS } from '@stage/shared';
import type { StageThemeColors } from './themeContext';

/** Shared layout/typography/motion tokens for the mobile app. */
export const SPACE = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32 } as const;
export const RADIUS = { xs: 8, sm: 12, md: 16, lg: 22, xl: 28, xxl: 34, pill: 999 } as const;
export const ICON = { xs: 12, sm: 16, md: 20, lg: 24, xl: 28 } as const;

export const COMPONENT = STAGE_COMPONENT_TOKENS;

/** Component-mapped icon sizes: xs 12, sm 14, md 16, lg 20, xl 24, hero 28. */
export const COMPONENT_ICON = COMPONENT.icon;

export const FONTS = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extraBold: 'Inter_800ExtraBold',
} as const;

export const TYPE = {
  display: {
    fontFamily: FONTS.extraBold,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800' as const,
    letterSpacing: -1,
  },
  title: {
    fontFamily: FONTS.extraBold,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800' as const,
    letterSpacing: -0.5,
  },
  section: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700' as const,
    letterSpacing: 0.4,
  },
  routeName: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700' as const,
    letterSpacing: -0.2,
  },
  body: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400' as const,
  },
  detail: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500' as const,
  },
  meta: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600' as const,
  },
} as const;

export const MOTION = {
  fast: 140,
  normal: 240,
  slow: 360,
  easing: Easing.out(Easing.cubic),
  stagger: 45,
} as const;

export const SHADOW = {
  card: {
    shadowColor: '#08140E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 2,
  },
  floating: {
    shadowColor: '#08140E',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 8,
  },
  sheet: {
    shadowColor: '#08140E',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.16,
    shadowRadius: 22,
    elevation: 12,
  },
  glow: {
    shadowColor: '#1ED777',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 4,
  },
} as const;

/**
 * Legacy glass surface helpers kept for the map/walking screens.
 * New screens use solid elevated surfaces from the semantic theme tokens.
 */
const glassShadow = (shadow: ViewStyle): ViewStyle => {
  if (Platform.OS === 'android') return {};
  return shadow;
};

export const GLASS = {
  card: (theme: StageThemeColors, selected = false): ViewStyle => ({
    backgroundColor: 'transparent',
    overflow: 'hidden',
    borderColor: selected ? theme.accentElectric : theme.borderSubtle,
    borderTopColor: selected ? theme.accentElectric : theme.glassHighlight,
    borderWidth: selected ? 1.5 : 1,
    ...glassShadow(selected ? SHADOW.glow : SHADOW.card),
  }),
  panel: (theme: StageThemeColors, active = false): ViewStyle => ({
    backgroundColor: 'transparent',
    overflow: 'hidden',
    borderColor: active ? theme.accentElectric : theme.borderSubtle,
    borderTopColor: active ? theme.accentElectric : theme.glassHighlight,
    borderWidth: active ? 1.5 : 1,
    ...glassShadow(active ? SHADOW.glow : SHADOW.card),
  }),
  floating: (theme: StageThemeColors): ViewStyle => ({
    backgroundColor: 'transparent',
    overflow: 'hidden',
    borderColor: theme.borderSubtle,
    borderTopColor: theme.glassHighlight,
    borderWidth: 1,
    ...glassShadow(SHADOW.floating),
  }),
  sheet: (theme: StageThemeColors): ViewStyle => ({
    backgroundColor: 'transparent',
    overflow: 'hidden',
    borderColor: theme.borderSubtle,
    borderTopColor: theme.glassHighlight,
    borderWidth: 1,
    ...glassShadow(SHADOW.sheet),
  }),
} as const;
